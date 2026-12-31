import AsyncStorage from '@react-native-async-storage/async-storage';
import { act, fireEvent } from '@testing-library/react-native';
import { router } from 'expo-router';
import { renderRouter, screen } from 'expo-router/testing-library';

import { addQuestion, confirmSheet, setAnswer, type Room } from '@/domain';
import {
  answerAll,
  asMe,
  asPartner,
  finishRecap,
  lockSheet,
  makeRoom,
  openRecap,
  partnerLeaves,
} from '@/domain/__tests__/helpers';
import { roomStore } from '@/features/room/roomStore';

import { makeSession, saveSession } from './session';

const Y = 2026;

beforeEach(async () => {
  await AsyncStorage.clear();
  roomStore.store.setState({ ready: false, session: null, notice: null, sync: 'synced' });
});

async function open(room: Room, initialUrl = `/recap/${Y}`) {
  await saveSession(makeSession(room));
  await renderRouter('./src/app', { initialUrl });
  await screen.findAllByRole('header');
}
const button = (name: string | RegExp) => screen.getByRole('button', { name });
const press = async (name: string | RegExp) => fireEvent.press(button(name));
const partnerDoes = (change: (room: Room) => Room) =>
  act(async () => {
    const session = roomStore.vault.get()!;
    roomStore.vault.set({ ...session, partner: change(session).partner });
  });

describe('연도 목록', () => {
  it('해를 추가하면 최근 순으로 쌓이고, 적지 않은 해는 다시 뺄 수 있다', async () => {
    await open(makeRoom(), '/recap');
    await press('다른 해 추가');
    await press('2024년 추가');
    expect(screen.getAllByRole('button', { name: /고르는 중/ })).toHaveLength(2);
    await press(/^2024년,/);
    await press('이 해 빼기');
    expect(screen).toHavePathname('/recap');
    expect(screen.queryByRole('button', { name: /^2024년,/ })).toBeNull();
  });

  it('상대도 가진 해는 뺄 수 없다', async () => {
    await open(makeRoom());
    expect(screen.queryByRole('button', { name: '이 해 빼기' })).toBeNull();
  });

  it('없는 해의 주소로 들어오면 목록으로 간다', async () => {
    await open(makeRoom(), '/recap/1999');
    expect(screen).toHavePathname('/recap');
  });
});

describe('질문지', () => {
  it('질문을 빼고 다시 넣고 추가한다', async () => {
    await open(makeRoom());
    await press('올해의 맛집 빼기');
    await press('올해의 맛집 다시 넣기');
    expect(button('올해의 맛집 빼기')).toBeOnTheScreen();

    await fireEvent.changeText(screen.getByLabelText('질문 추가'), '같이 간 곳');
    await press('추가');
    expect(button('같이 간 곳 빼기')).toBeOnTheScreen();
    expect(screen.getByText('지우님이 추가')).toBeOnTheScreen();
  });

  it('상대가 추가한 질문은 뺄 수 없다', async () => {
    await open(asPartner(makeRoom(), (r) => addQuestion(r, Y, { id: 'x', text: '상대 질문' })));
    expect(screen.getByText('민준님이 추가')).toBeOnTheScreen();
    expect(screen.queryByRole('button', { name: '상대 질문 빼기' })).toBeNull();
  });

  it('확인한 뒤 질문이 바뀌면 다시 확인하고, 둘 다 확인하면 답을 쓴다', async () => {
    await open(makeRoom());
    await press('이 질문지로 할게요');
    expect(button('확인했어요')).toBeDisabled();
    await partnerDoes((room) =>
      asPartner(room, (r) => addQuestion(r, Y, { id: 'x', text: '상대 질문' })),
    );
    expect(screen.getByText(/질문이 바뀌었어요/)).toBeOnTheScreen();
    await press('이 질문지로 할게요');
    await partnerDoes((room) => asPartner(room, (r) => confirmSheet(r, Y)));
    expect(screen.getByText('0 / 10')).toBeOnTheScreen();
  });

  it('질문이 하나도 없으면 확인할 수 없다', async () => {
    await open(makeRoom());
    for (const item of screen.getAllByRole('button', { name: / 빼기$/ })) {
      await fireEvent.press(item);
    }
    expect(button('이 질문지로 할게요')).toBeDisabled();
    expect(screen.getByText(/질문이 하나도 없어요/)).toBeOnTheScreen();
  });
});

describe('답 쓰기', () => {
  it('입력을 누르면 저장하고 목록으로 돌아온다', async () => {
    await open(lockSheet(makeRoom(), Y));
    await press(/^올해의 맛집, 아직/);
    expect(screen).toHavePathname(`/recap/${Y}/q5`);
    await fireEvent.changeText(screen.getByLabelText('올해의 맛집 답'), '냉면집');
    expect(roomStore.vault.get()!.me.recaps[Y]!.answers.q5).toBeUndefined();
    await press('입력');
    expect(roomStore.vault.get()!.me.recaps[Y]!.answers.q5).toBe('냉면집');
    expect(screen).toHavePathname(`/recap/${Y}`);
    expect(button('올해의 맛집, 냉면집')).toBeOnTheScreen();
    expect(button('다 적었어요, 보내기')).toBeDisabled();
  });

  it('입력을 누르지 않고 나가면 전에 저장한 답이 그대로 남는다', async () => {
    await open(asMe(lockSheet(makeRoom(), Y), (r) => setAnswer(r, Y, 'q5', '냉면집')));
    await press('올해의 맛집, 냉면집');
    await fireEvent.changeText(screen.getByLabelText('올해의 맛집 답'), '고치던 글');
    await act(async () => router.back());
    expect(screen).toHavePathname(`/recap/${Y}`);
    await press('올해의 맛집, 냉면집');
    expect(screen.getByLabelText('올해의 맛집 답')).toHaveProp('value', '냉면집');
  });

  it('다 적으면 보내고, 기다리는 동안 읽거나 다시 고칠 수 있다', async () => {
    const locked = lockSheet(makeRoom(), Y);
    await open(asMe(locked, (r) => answerAll(r, Y)));
    await press('다 적었어요, 보내기');
    expect(roomStore.vault.get()!.me.recaps[Y]!.done).toBe(true);
    await press(/^올해의 맛집,/);
    expect(screen.getByLabelText('올해의 맛집 답')).toHaveProp('editable', false);
    await press(`${Y}년 결산 목록으로`);
    await press('조금 더 고칠래요');
    expect(button('다 적었어요, 보내기')).toBeEnabled();
  });

  it('상대가 먼저 보내면 알리지만 상대 답은 보여 주지 않는다', async () => {
    await open(asPartner(lockSheet(makeRoom(), Y), (r) => finishRecap(r, Y)));
    expect(screen.getByText('민준님은 다 적었어요')).toBeOnTheScreen();
    expect(screen.queryByText('민준 q5')).toBeNull();
  });

  it('기다리며 내 답을 읽는 동안 열리면 함께 보기로 간다', async () => {
    await open(asMe(lockSheet(makeRoom(), Y), (r) => finishRecap(r, Y)), `/recap/${Y}/q5`);
    await partnerDoes((room) => asPartner(room, (r) => finishRecap(r, Y)));
    expect(screen).toHavePathname(`/recap/${Y}`);
    expect(screen.getByText('민준 q5')).toBeOnTheScreen();
  });
});

describe('함께 보기', () => {
  it('만든 사람의 답이 위에 오고, 고치는 버튼이 없다', async () => {
    await open(openRecap(makeRoom(), Y));
    const shown = screen.getAllByText(/^(지우|민준) q5$/).map((node) => node.props.children);
    expect(shown).toEqual(['지우 q5', '민준 q5']);
    expect(screen.queryByRole('button', { name: '조금 더 고칠래요' })).toBeNull();
  });

  it('상대가 나가면 내 답만 읽는다', async () => {
    const asked = asPartner(makeRoom(), (r) => addQuestion(r, Y, { id: 'x', text: '지워질 질문' }));
    const locked = lockSheet(asked, Y);
    await open(partnerLeaves(asMe(locked, (r) => setAnswer(r, Y, 'x', '내 답'))));
    expect(screen.getByText('상대가 추가한 질문')).toBeOnTheScreen();
    expect(screen.getByText('내 답')).toBeOnTheScreen();
    expect(screen.queryByText('지워질 질문')).toBeNull();
  });
});
