import { redoOf, type YearKind } from '@/domain';
import { T } from '@/ui/T';

import { useRoom } from './roomStore';

type Props = { kind: YearKind; year: number; children: string };

/** 새 방으로 옮겨서 다시 확인하거나 완료해야 하는 해에만 보인다. */
export function RedoNote({ kind, year, children }: Props) {
  const show = useRoom(({ session }) => session && redoOf(session, session.redo, kind, year) !== null);
  return show ? <T>{children}</T> : null;
}
