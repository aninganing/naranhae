# 나란해

둘이서 해마다 한 해를 결산하고 새 목표를 적는 앱이에요. 커플이나 친구 두 명이 함께 써요.
각자 적는 동안에는 서로 볼 수 없고, **둘 다 완료하면 함께 열려요.**

| 결산 적기 | 함께 연 결산 | 목표와 달성률 | 우리 |
|---|---|---|---|
| <img src="docs/images/write.png" width="200" alt="질문마다 동그라미 안에 답을 적는 2026년 결산 화면"> | <img src="docs/images/recap.png" width="200" alt="두 사람의 답이 질문별로 나란히 보이는 화면"> | <img src="docs/images/goals.png" width="200" alt="두 사람의 2027년 목표와 달성률이 보이는 화면"> | <img src="docs/images/us.png" width="200" alt="두 사람의 이름과 함께 연 횟수가 보이는 화면"> |

화면 속 이름과 글은 예시예요.

## 기능

- **결산**: 함께 질문을 고르고 각자 답을 적어요. 둘 다 보내면 답이 나란히 열려요.
- **목표**: 새해 목표를 적고, 함께 연 뒤에는 이룬 것을 체크하며 달성률을 봐요.
- **초대**: 여섯 자리 코드로 둘만의 방을 만들어요.
- **기록 되찾기**: Google 계정을 연결해 두면 폰을 바꿔도 완료한 기록을 불러와요.
- **인터넷이 끊겨도**: 적던 글은 폰에 남고, 다시 연결되면 이어서 맞춰요.

## 신경 쓴 점

- **미리 볼 수 없게 서버에서 막기**: 완료하지 않은 글은 서버에 올리지 않아요. 상대의 글은 둘 다 완료한 해만 읽을 수 있게 Firestore 보안 규칙으로 막고, 규칙을 따로 테스트해요.
- **아이폰에서 바로 갱신하기**: 사파리 엔진이 이어진 응답을 붙잡아 상대 소식이 늦게 보였어요. 연결 방식을 긴 폴링으로 바꿔, 상대가 들어온 것이 보이기까지 30.7초에서 0.8초로 줄였어요(WebKit 측정).
- **규칙은 한곳에**: 공개 조건, 달성률, 연도 계산은 React와 Firebase를 모르는 순수 함수로 `src/domain`에 모았어요.

## 기술

Expo SDK 58 · React Native · TypeScript · Expo Router · Zustand · Firebase(Auth, Firestore, Hosting) · zod · Jest

웹으로 빌드해 아이폰 홈 화면 앱으로 써요.

```
src/
  app/        화면 경로
  features/   결산, 목표, 방, 계정, 설치 안내
  domain/     규칙과 계산(순수 함수)
  sync/       Firestore 읽기와 쓰기
  ui/         함께 쓰는 컴포넌트
  theme/      색, 글자, 간격
```

## 실행

Node.js 24와 JDK 25 이상이 필요해요. 에뮬레이터를 쓰면 Firebase 계정이나 `.env` 없이 켤 수 있어요.

```bash
npm install

# 터미널 1: 에뮬레이터
npx firebase emulators:start --only firestore,auth --project demo-naranhae

# 터미널 2: 앱
EXPO_PUBLIC_USE_EMULATOR=1 npx expo start --web -c
```

두 사람을 시험하려면 한 명은 일반 창, 다른 한 명은 시크릿 창으로 열어요. 에뮬레이터를 끄면 서버의 시험 기록은 사라져요.

| 명령 | 하는 일 |
|---|---|
| `npm run check` | 타입 검사, 린트, 테스트 |
| `npm run verify` | `check`에 웹 빌드, 보안 규칙 테스트, 두 사람 공유 테스트까지 |

`verify`는 에뮬레이터를 직접 켜므로, 켜 둔 에뮬레이터가 있으면 먼저 꺼요.

실제 Firebase 프로젝트에 연결하는 방법은 [Firebase 설정](docs/FIREBASE.md), 배포는 [웹 앱](docs/WEB.md)에 있어요.

## 문서

- [기능과 규칙](docs/SPEC.md)
- [데이터 구조와 공개 조건](docs/DATA.md)
- [디자인](docs/DESIGN.md)
- [웹 앱과 배포](docs/WEB.md)
- [Firebase 설정](docs/FIREBASE.md)
