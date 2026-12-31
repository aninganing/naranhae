import { redoOf, type YearKind } from '@/domain';
import type { Session } from '@/sync/schema';

/** 새 방으로 옮긴 해에서 다시 할 일이 있으면 목록에 상태 대신 보여 줄 글 */
export function redoText(session: Session, kind: YearKind, year: number): string | null {
  switch (redoOf(session, session.redo, kind, year)) {
    case 'complete':
      return '다시 완료해 주세요';
    case 'sheet':
      return '질문지를 다시 확인해 주세요';
    case null:
      return null;
  }
}
