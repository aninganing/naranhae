<!-- create-expo-app이 만든 AGENTS.md 맨 아래에 붙여 넣으세요. 원래 있던 Expo 안내는 지우지 않습니다. -->

# 나란해

둘이서 해마다 결산과 목표를 적고, 둘 다 완료하면 서로의 내용이 열리는 앱. 커플이나 친구 두 명이 쓴다.

## 먼저 읽을 문서

- `docs/SPEC.md`: 기능과 규칙. 동작이 헷갈리면 여기가 기준이다.
- `docs/DATA.md`: 데이터 구조, 공개 조건, Firestore 규칙. `src/domain`이나 `src/sync`를 고치기 전에 읽는다.
- `docs/DESIGN.md`: 색, 글자, 화면별 배치. UI를 만들기 전에 읽는다.
- `docs/FIREBASE.md`: 에뮬레이터, 콘솔, 규칙 배포. Firebase를 설정하거나 배포하기 전에 읽는다.

문서와 다르게 해야 할 것 같으면 코드를 먼저 바꾸지 말고 이유를 말하고 물어본다.

## 스택

- Expo SDK 58, React Native, TypeScript strict
- Expo Router(`src/app`), Zustand(상태), AsyncStorage(폰 저장)
- Firebase JS SDK: 익명 로그인, Firestore
- react-native-svg(원, 고리 차트), zod(밖에서 들어온 데이터 검증), expo-clipboard(초대 코드 복사)
- 테스트: jest-expo, React Native Testing Library, `@firebase/rules-unit-testing`, firebase-tools(에뮬레이터, 규칙 배포. 개발 의존성)

패키지는 `npx expo install`로 넣는다. 목록에 없는 라이브러리는 넣기 전에 물어본다.

## 폴더

```
src/
  app/          화면 경로만. 로직을 두지 않는다
  features/     recap, goals, room 별 컴포넌트와 훅
  domain/       순수 함수와 타입. React, RN, Firebase를 import하지 않는다
  sync/         Firestore 읽기와 쓰기
  ui/           여러 기능이 함께 쓰는 컴포넌트
  theme/        색, 글자, 간격 토큰
```

## 코드 규칙

- 공개 조건, 달성률, 연도 계산 같은 규칙은 `domain`에만 둔다. 컴포넌트는 결과를 받아 그린다.
- 색과 글자 크기는 `theme` 토큰만 쓴다. 컴포넌트에 색상 코드를 직접 쓰지 않는다.
- 글자는 모두 공용 `T` 컴포넌트로 그린다. 한글 줄바꿈과 글꼴이 여기서 정해진다.
- 누를 수 있는 것은 44px 이상, `accessibilityRole`과 이름을 붙인다.
- 입력칸과 버튼을 가로로 둘 때 입력칸에 `flex: 1, minWidth: 0`을 준다.
- 화면 문구는 한국어 해요체. 이름 뒤에 이/가, 와/과처럼 받침에 따라 달라지는 조사를 붙이지 않는다.
- 사용자는 RN이 처음이고 React 실무 경험이 있다. 웹과 다르게 동작하는 부분은 짧게 이유를 설명한다.

## 절대 어기면 안 되는 것

- 완료하지 않은 해의 답과 목표를 서버에 올리지 않는다.
- 상대의 답은 둘 다 완료한 해만 읽을 수 있다. 화면에서 가리는 것으로 끝내지 말고 Firestore 규칙으로 막는다.
- 각자 자기 문서만 쓴다. 상대 문서를 고치는 코드를 만들지 않는다.
- `.env`와 키를 커밋하지 않는다.
- 실제 Firebase 프로젝트에 규칙을 올리거나 데이터를 지우기 전에 사용자에게 물어본다.

## 끝내기 전에

`npm run check`(타입 검사, 린트, 테스트. 규칙 테스트는 뺀다)를 통과해야 완료다. UI를 바꿨으면 실제 화면으로 확인하고, 확인하지 못했으면 그렇다고 말한다.
`firestore.rules`를 고쳤으면 `npm run test:rules`도 통과해야 한다.
