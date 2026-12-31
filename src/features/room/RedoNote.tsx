import { needsRedo, type YearKind } from '@/domain';
import { T } from '@/ui/T';

import { useRoom } from './roomStore';

type Props = { kind: YearKind; year: number; children: string };

/** 새 방으로 옮겨서 다시 완료해야 하는 해에만 보인다. */
export function RedoNote({ kind, year, children }: Props) {
  const show = useRoom(({ session }) => session && needsRedo(session, session.redo, kind, year));
  return show ? <T>{children}</T> : null;
}
