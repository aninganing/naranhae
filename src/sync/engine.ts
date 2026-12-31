import {
  disableNetwork,
  enableNetwork,
  getDocFromServer,
  onSnapshot,
  type DocumentSnapshot,
  type Firestore,
  type FirestoreError,
  type Unsubscribe,
} from 'firebase/firestore';

import {
  adoptServer,
  fromServer,
  movedSide,
  outgoing,
  redoYears,
  trimRedo,
  type Outgoing,
} from '../domain';
import { nextStep, same } from './diff';
import {
  commitStep,
  fetchDocs,
  isDenied,
  parseYears,
  retryDenied,
  roomRef,
  sideRef,
  updatedAtOf,
  yearRef,
  yearsRef,
} from './docs';
import { createRoomWith, leaveRoom } from './rooms';
import {
  planDocSchema,
  recapDocSchema,
  roomDocSchema,
  sheetDocSchema,
  sideDocSchema,
  type Session,
} from './schema';

/** synced: 다 올림, pending: 올리는 중, stuck: 오래 올리지 못함 */
export type SyncState = 'synced' | 'pending' | 'stuck';
/** rejected: 서버가 거절함, opened: 고치려는 순간 상대가 완료해서 결산이 열림, adopted: 다른 기기의 기록을 따름, left: 다른 기기에서 방을 나감, moved: 새 방으로 옮겨서 다시 확인하거나 완료할 해가 있음 */
export type SyncNotice = 'rejected' | 'opened' | 'adopted' | 'left' | 'moved';

/** 폰에 저장된 내용을 다루는 곳. 스토어가 구현한다. */
export type Vault = {
  get(): Session | null;
  set(session: Session | null): void;
  /** 지금까지 넣은 내용이 폰에 저장될 때까지 기다린다 */
  saved(): Promise<void>;
  subscribe(listener: () => void): () => void;
  setState(state: SyncState): void;
  notify(notice: SyncNotice): void;
};

export type Sync = {
  /** 앱으로 돌아왔을 때 연결을 새로 잇고, 기다리지 않고 바로 다시 올려 본다 */
  retryNow(): void;
  /** 서버에서 지워진 것을 확인한 뒤 폰에서도 지운다 */
  leave(): Promise<void>;
  /** 내 글을 갖고 새 방을 만든 뒤 전 방에서 나간다. 새 방을 만들지 못하면 그대로 둔다 */
  restart(now: Date): Promise<void>;
  /** 멈추고, 하던 요청이 끝날 때까지 기다릴 수 있게 돌려준다 */
  stop(): Promise<void>;
};

type Options = { db: Firestore; vault: Vault; retryMs?: number; stuckMs?: number };

const MAX_RETRY_MS = 10_000;

export function startSync({ db, vault, retryMs = 1000, stuckMs = 10_000 }: Options): Sync {
  const first = vault.get();
  if (!first) throw new Error('들어간 방이 없다');
  const { code } = first;
  const uid = first.me.id;

  let stopped = false;
  const cleanups = new Set<() => void>();

  const patch = (change: Partial<Session>) => {
    const session = vault.get();
    if (session && !stopped) vault.set({ ...session, ...change });
  };

  const later = (ms: number, run: () => void) => {
    const cancel = () => {
      clearTimeout(timer);
      cleanups.delete(cancel);
    };
    const timer = setTimeout(() => {
      cleanups.delete(cancel);
      run();
    }, ms);
    cleanups.add(cancel);
    return cancel;
  };

  function stop() {
    if (stopped) return;
    stopped = true;
    wake();
    for (const cleanup of [...cleanups]) cleanup();
  }

  // ── 내 몫 올리기 ──────────────────────────────────────────

  let running: Promise<void> | null = null;
  let paused = false;
  let checkServer = false;
  let rejected = false;
  let wake = () => {};
  let cancelStuck: (() => void) | null = null;

  const sleep = (ms: number) =>
    new Promise<void>((resolve) => {
      const cancel = later(ms, resolve);
      wake = () => {
        cancel();
        resolve();
      };
    });

  function markPending() {
    if (cancelStuck) return;
    vault.setState('pending');
    cancelStuck = later(stuckMs, () => vault.setState('stuck'));
  }

  function markSynced() {
    cancelStuck?.();
    cancelStuck = null;
    vault.setState('synced');
  }

  /** 서버의 내 문서를 읽어, 이 폰이 올린 것인지 다른 기기가 고친 것인지 가린다. */
  async function reconcile() {
    const docs = await fetchDocs(db, code, uid, { mine: true });
    const session = vault.get();
    if (!session || stopped) return;

    if ('left' in docs.side) {
      vault.set(null);
      vault.notify('left');
      stop();
      return;
    }
    const at = updatedAtOf(docs);
    if (!rejected && at === updatedAtOf(session.synced)) {
      patch({ attempt: null });
    } else if (!rejected && at === session.attempt) {
      // 올렸지만 응답만 받지 못했다. 그 뒤에 폰에서 고친 것은 그대로 둔다.
      patch({ synced: docs, attempt: null });
    } else {
      const unsent = nextStep(session.synced, outgoing(session.me)) !== null;
      const me = adoptServer(session.me, docs);
      patch({ me, synced: docs, attempt: null });
      // 완료를 풀려다 거절됐으면 그 사이 결산이 열린 것이다.
      const opened = Object.entries(me.recaps).some(
        ([year, recap]) => recap.done && session.me.recaps[year]?.done === false,
      );
      if (rejected) vault.notify(opened ? 'opened' : 'rejected');
      else if (unsent) vault.notify('adopted');
    }
    rejected = false;
  }

  async function pushAll() {
    let delay = retryMs;
    while (!stopped && !paused) {
      const session = vault.get();
      if (!session) return;
      let checking = false;
      try {
        if (checkServer || session.attempt !== null) {
          checking = true;
          await reconcile();
          checkServer = false;
          continue;
        }
        const step = nextStep(session.synced, outgoing(session.me));
        if (!step || 'left' in step.next.side) {
          markSynced();
          return;
        }
        const before = updatedAtOf(session.synced);
        const updatedAt = Math.max(Date.now(), before + 1);
        const next: Outgoing = { ...step.next, side: { ...step.next.side, updatedAt } };
        // 응답을 못 받고 앱이 꺼져도 다시 켰을 때 내가 쓴 것인지 알 수 있게 먼저 적어 둔다.
        patch({ attempt: updatedAt });
        await vault.saved();

        const result = await retryDenied(() =>
          commitStep(db, code, uid, { ...step, next }, before),
        );
        if (result === 'stale') {
          // 내가 쓴 것이 아니라고 확인됐으므로 시도한 기록을 지운다.
          patch({ attempt: null });
          checkServer = true;
          continue;
        }
        const me = vault.get()?.me;
        if (me) patch({ me: { ...me, updatedAt }, synced: next, attempt: null });
        delay = retryMs;
      } catch (error) {
        if (stopped) return;
        if (isDenied(error) && !checking) {
          rejected = true;
          checkServer = true;
          continue;
        }
        markPending();
        await sleep(delay);
        delay = Math.min(delay * 2, MAX_RETRY_MS);
      }
    }
  }

  const hasUnsent = () => {
    const session = vault.get();
    return session !== null && nextStep(session.synced, outgoing(session.me)) !== null;
  };

  function push() {
    if (running || stopped || paused) return;
    // pushAll이 폰에 저장하면 곧바로 여기로 다시 들어온다. 두 개가 함께 돌지 않게 먼저 표시한다.
    running = Promise.resolve()
      .then(pushAll)
      .finally(() => {
        running = null;
        // 끝나는 사이에 새로 바뀐 것이 있으면 이어서 한다.
        if (checkServer || hasUnsent()) push();
      });
  }

  // ── 전에 쓰던 방에서 나가기 ─────────────────────────────────

  /** 새 코드로 다시 시작하면서 나가지 못한 방에서 마저 나간다. */
  async function leaveOldRooms() {
    for (;;) {
      const [old, ...rest] = vault.get()?.leaving ?? [];
      if (!old || stopped) return;
      await leaveRoom(db, old, uid);
      patch({ leaving: rest.length > 0 ? rest : undefined });
    }
  }

  function retryLeaving(delay = retryMs) {
    leaveOldRooms().catch(() => {
      if (!stopped) later(delay, () => retryLeaving(Math.min(delay * 2, MAX_RETRY_MS)));
    });
  }

  // ── 받기 ────────────────────────────────────────────────

  /** 구독은 오류가 나면 끝나므로 잠시 뒤 다시 건다. */
  function watch(
    subscribe: (onError: (error: FirestoreError) => void) => Unsubscribe,
  ): Unsubscribe {
    let unsubscribe = () => {};
    let cancelRetry = () => {};
    const start = () => {
      unsubscribe = subscribe(() => {
        cancelRetry = later(retryMs, start);
      });
    };
    const end = () => {
      cancelRetry();
      unsubscribe();
      cleanups.delete(end);
    };
    cleanups.add(end);
    start();
    return end;
  }

  const live = { includeMetadataChanges: true };
  /** 인터넷이 없으면 빈 캐시가 '없음'으로 온다. 서버가 답한 것만 쓴다. */
  const fromServerOnly = (snapshot: DocumentSnapshot) =>
    snapshot.metadata.fromCache ? undefined : snapshot.data();

  watch((onError) =>
    onSnapshot(
      sideRef(db, code, uid),
      live,
      (snapshot) => {
        const parsed = sideDocSchema.safeParse(fromServerOnly(snapshot));
        const session = vault.get();
        if (!parsed.success || !session) return;
        const at = 'left' in parsed.data ? null : parsed.data.updatedAt;
        if (at !== null && [updatedAtOf(session.synced), session.attempt].includes(at)) return;
        checkServer = true;
        push();
      },
      onError,
    ),
  );

  let partnerId: string | null = null;
  const theirs: { side?: Outgoing['side']; sheets?: Outgoing['sheets'] } & Pick<
    Outgoing,
    'recaps' | 'plans'
  > = { recaps: {}, plans: {} };
  const asked = new Set<string>();
  let endPartner = () => {};

  function showPartner() {
    const { side, sheets, recaps, plans } = theirs;
    if (!partnerId || !side || !sheets) return;
    const partner = fromServer(partnerId, { side, sheets, recaps, plans });
    if (!same(partner, vault.get()?.partner)) patch({ partner });
    askOpened();
  }

  /** 둘 다 완료했고 내 것이 서버에 저장된 해만 상대 답과 목표를 달라고 한다. */
  function askOpened() {
    const mine = vault.get()?.synced;
    const { side, sheets } = theirs;
    if (!mine || !partnerId || !side || !sheets || 'left' in side || 'left' in mine.side) return;
    const id = partnerId;

    for (const year of side.recapsDone) {
      const signed = mine.sheets[year]?.sheetSig;
      const locked = signed && signed === sheets[year]?.sheetSig;
      const key = `recaps/${year}`;
      if (!mine.recaps[year] || !locked || theirs.recaps[year] || asked.has(key)) continue;
      asked.add(key);
      // 열린 답은 바뀌지 않으므로 한 번만 받는다.
      getDocFromServer(yearRef(db, code, id, 'recaps', year))
        .then((snapshot) => {
          theirs.recaps[year] = recapDocSchema.parse(snapshot.data());
          if (!stopped) showPartner();
        })
        .catch(() => {
          if (stopped) return;
          later(retryMs, () => {
            asked.delete(key);
            askOpened();
          });
        });
    }

    for (const year of side.plansDone) {
      const key = `plans/${year}`;
      if (!mine.plans[year] || asked.has(key)) continue;
      asked.add(key);
      const end = watch((onError) =>
        onSnapshot(
          yearRef(db, code, id, 'plans', year),
          live,
          (snapshot) => {
            const parsed = planDocSchema.safeParse(fromServerOnly(snapshot));
            if (!parsed.success) return;
            theirs.plans[year] = parsed.data;
            showPartner();
          },
          onError,
        ),
      );
      const before = endPartner;
      endPartner = () => {
        before();
        end();
      };
    }
  }

  function watchPartner(id: string) {
    if (partnerId) return;
    partnerId = id;
    // 전에 받은 답과 목표를 지우지 않고 이어서 쓴다.
    const known = vault.get()?.partner;
    if (known) {
      for (const [year, { answers }] of Object.entries(known.recaps)) {
        if (Object.keys(answers).length > 0) theirs.recaps[year] = { answers };
      }
      for (const [year, { goals }] of Object.entries(known.plans)) {
        if (goals.length > 0) theirs.plans[year] = { goals };
      }
    }
    const endSide = watch((onError) =>
      onSnapshot(
        sideRef(db, code, id),
        live,
        (snapshot) => {
          const parsed = sideDocSchema.safeParse(fromServerOnly(snapshot));
          if (!parsed.success) return;
          if ('left' in parsed.data) {
            // 나간 사람의 글은 이 폰에서도 지운다.
            patch({
              partner: fromServer(id, { side: parsed.data, sheets: {}, recaps: {}, plans: {} }),
            });
            endPartner();
            return;
          }
          theirs.side = parsed.data;
          showPartner();
        },
        onError,
      ),
    );
    const endSheets = watch((onError) =>
      onSnapshot(
        yearsRef(db, code, id, 'sheets'),
        live,
        (snapshot) => {
          if (snapshot.metadata.fromCache) return;
          try {
            theirs.sheets = parseYears(sheetDocSchema, snapshot);
          } catch {
            return;
          }
          showPartner();
        },
        onError,
      ),
    );
    endPartner = () => {
      endSide();
      endSheets();
    };
  }

  if (first.partner) {
    if (!first.partner.left) watchPartner(first.partner.id);
  } else {
    const end = watch((onError) =>
      onSnapshot(
        roomRef(db, code),
        live,
        (snapshot) => {
          const parsed = roomDocSchema.safeParse(fromServerOnly(snapshot));
          const id = parsed.data?.members.find((member) => member !== uid);
          if (!id) return;
          watchPartner(id);
          end();
        },
        onError,
      ),
    );
  }

  cleanups.add(
    vault.subscribe(() => {
      if (stopped || !vault.get()) return;
      askOpened();
      if (hasUnsent()) markPending();
      push();
    }),
  );
  if (hasUnsent()) markPending();
  push();
  retryLeaving();

  return {
    retryNow() {
      if (stopped) return;
      // 아이폰이 다른 앱에 다녀오는 동안 연결을 멈추면, 끊긴 줄 모르고 새 소식을 받지 못한다.
      disableNetwork(db)
        .finally(() => enableNetwork(db))
        .catch((error) => console.warn('연결을 새로 잇지 못함', error))
        .finally(() => {
          wake();
          push();
        });
    },
    async leave() {
      paused = true;
      wake();
      try {
        await running;
        // 나가면 전 방의 코드도 잊으므로 먼저 나간다.
        await leaveOldRooms();
        await leaveRoom(db, code, uid);
      } catch (error) {
        paused = false;
        push();
        throw error;
      }
      stop();
      vault.set(null);
      await vault.saved();
    },
    async restart(now) {
      paused = true;
      wake();
      try {
        await running;
        const before = vault.get();
        if (!before || stopped) throw new Error('들어간 방이 없다');
        const created = await createRoomWith(db, movedSide(before, now));
        const latest = vault.get();
        if (!latest || stopped) throw new Error('들어간 방이 없다');
        // 만드는 동안 적은 것도 옮긴다.
        const me =
          latest.me === before.me
            ? created.me
            : {
                ...movedSide({ me: latest.me, partner: before.partner }, now),
                updatedAt: created.me.updatedAt,
              };
        // 전 방에 새 방의 내용을 올리지 않게 멈춘 다음, 나갈 코드와 새 방을 한 번에 저장한다.
        stop();
        const redo = trimRedo(me, redoYears(latest, latest.redo));
        vault.set({ ...created, me, leaving: [...(latest.leaving ?? []), code], redo });
        if (redo) vault.notify('moved');
        await vault.saved();
      } catch (error) {
        paused = false;
        push();
        throw error;
      }
    },
    async stop() {
      stop();
      await running;
    },
  };
}
