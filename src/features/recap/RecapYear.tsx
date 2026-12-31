import { recapStatus, type Room } from '@/domain';
import { RemoveYear } from '@/features/room/RemoveYear';

import { AnswerCircles } from './AnswerCircles';
import { MyAnswers } from './MyAnswers';
import { OpenedRecap } from './OpenedRecap';
import { SheetEditor } from './SheetEditor';

type Props = { room: Room; year: number };

/** 한 해 결산. 두 사람의 상태에 맞는 화면을 고른다. */
export function RecapYear({ room, year }: Props) {
  return (
    <>
      <Content room={room} year={year} />
      <RemoveYear room={room} kind="recaps" year={year} />
    </>
  );
}

function Content({ room, year }: Props) {
  switch (recapStatus(room, year).kind) {
    case 'choosing':
      return <SheetEditor room={room} year={year} />;
    case 'writing':
    case 'waiting':
      return <AnswerCircles room={room} year={year} />;
    case 'opened':
      return <OpenedRecap room={room} year={year} />;
    case 'partnerLeft':
      return <MyAnswers me={room.me} year={year} />;
  }
}
