import { Redirect, router, useLocalSearchParams } from 'expo-router';

import { questionsOf, recapStatus } from '@/domain';
import { AnswerEditor } from '@/features/recap/AnswerEditor';
import { useRoomYear } from '@/features/room/useRoomYear';

/** 탭 없이 화면 전체를 쓰려고 (tabs) 밖에 둔다. */
export default function AnswerScreen() {
  const { question: id } = useLocalSearchParams<{ question: string }>();
  const found = useRoomYear('recaps');
  if (!found) return <Redirect href="/recap" />;

  const { room, year } = found;
  const list = `/recap/${year}` as const;
  const question = questionsOf(room, year).find((item) => item.id === id);
  const readable = ['writing', 'waiting'].includes(recapStatus(room, year).kind);
  // 기다리는 동안 상대가 완료하면 함께 보기로 간다.
  if (!question || !readable) return <Redirect href={list} />;

  // 주소로 바로 들어와 돌아갈 화면이 없으면 목록을 연다.
  const close = () => (router.canGoBack() ? router.back() : router.replace(list));
  return <AnswerEditor room={room} year={year} question={question} onClose={close} />;
}
