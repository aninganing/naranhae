import { confirmSheet, questionsOf, type Room, setAnswer, submitRecap } from '../../src/domain';
import { fetchDocs } from '../../src/sync/docs';
import { createRoom, joinRoom } from '../../src/sync/rooms';
import { Phone, signIn, until } from './helpers';

export const NOW = new Date(2026, 11, 30, 12);
export const Y = 2026;
export const PLAN = 2027;

export async function host() {
  const account = await signIn();
  const session = await createRoom(account.db, {
    uid: account.uid,
    name: '지우',
    sinceYear: 2023,
    now: NOW,
  });
  return new Phone(account).open(session);
}

export async function guest(code: string) {
  const account = await signIn();
  const session = await joinRoom(account.db, { uid: account.uid, name: '민준', code, now: NOW });
  return new Phone(account).open(session);
}

export async function couple() {
  const a = await host();
  const b = await guest(a.session.code);
  await until(() => a.session.partner !== null);
  await Promise.all([a.settled(), b.settled()]);
  return { a, b };
}

export const room = (phone: Phone): Room => phone.session;
export const recap = (phone: Phone) => phone.session.me.recaps[Y]!;
export const theirRecap = (phone: Phone) => phone.session.partner?.recaps[Y];

export function writeAnswers(phone: Phone, text = '비밀') {
  for (const q of questionsOf(room(phone), Y)) {
    phone.act((r) => setAnswer(r, Y, q.id, `${phone.session.me.name} ${text}`));
  }
}
export function finishRecap(phone: Phone, text?: string) {
  writeAnswers(phone, text);
  phone.act((r) => submitRecap(r, Y));
}

/** 질문지를 확정한 두 사람 */
export async function lockedCouple() {
  const phones = await couple();
  const { a, b } = phones;
  a.act((r) => confirmSheet(r, Y));
  b.act((r) => confirmSheet(r, Y));
  // 동시에 확인하면 에뮬레이터가 잠금을 푸느라 10초 가까이 걸릴 때가 있다.
  const locked = () => theirRecap(a)?.sheetSig !== '' && theirRecap(b)?.sheetSig !== '';
  await until(locked, 25_000);
  await Promise.all([a.settled(), b.settled()]);
  return phones;
}

export const serverDocs = (phone: Phone) =>
  fetchDocs(phone.account.db, phone.session.code, phone.account.uid, { mine: true });
