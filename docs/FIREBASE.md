# Firebase 설정

## 누가 무엇을 하나

| 할 일 | 누가 | 언제 |
|---|---|---|
| 에뮬레이터 설정, 규칙 작성과 테스트, 연결 코드 | Claude Code | 3~4단계 |
| Firebase 프로젝트 만들기, 익명과 Google 로그인 켜기, 데이터베이스와 Hosting 만들기 | 사람(콘솔) | 4단계가 끝난 뒤, 아이폰에서 시험하기 전 |
| `.gitignore`에 `.env` 넣기, `.env.example` 만들기 | Claude Code | 1단계 |
| 자바(JDK) 설치 | 사람 | 3단계 전 |
| `.env`에 값 넣기 | 사람 | 콘솔 설정 직후 |
| `firebase login` | 사람(브라우저 로그인) | 규칙을 올리기 전 |
| 규칙과 웹 앱 올리기 | Claude Code. 사람이 승인한 뒤 | 4.5단계, 7단계 |

1~4단계는 에뮬레이터만 쓰므로 Firebase 계정이 없어도 진행할 수 있다.

## 1. 에뮬레이터 (Claude Code)

- `firebase-tools`를 개발 의존성으로 설치한다. 자바가 필요하다. 필요한 버전은 설치한 `firebase-tools`가 알려 주는 대로 맞춘다(2026년 12월 확인한 버전은 JDK 25 이상).
- `firebase.json`에 Firestore와 Auth 에뮬레이터를 설정하고 규칙 파일로 `firestore.rules`를 가리킨다.
- 프로젝트 id는 `demo-naranhae`를 쓴다. `demo-`로 시작하면 실제 프로젝트에 연결되지 않는다.
- `npm run test:rules`로 에뮬레이터를 켜고 규칙 테스트를 실행한 뒤 끄게 한다. 규칙 테스트는 jest-expo가 아니라 Node 환경으로 실행하고, `npm run check`에는 넣지 않는다. 에뮬레이터가 꺼져 있어도 `check`가 통과해야 한다.
- 4단계의 두 클라이언트 테스트처럼 에뮬레이터가 필요한 다른 테스트도 `check`에서 빼고 `npm run test:sync`로 따로 실행한다.
- `EXPO_PUBLIC_USE_EMULATOR=1`일 때만 앱이 에뮬레이터에 연결한다. 이때는 `.env`의 Firebase 값이 없어도 프로젝트 id `demo-naranhae`와 가짜 API 키로 켜진다.
- 실제 폰에서는 `localhost`가 폰 자신이다. 에뮬레이터에 연결하려면 `EXPO_PUBLIC_EMULATOR_HOST`에 컴퓨터의 와이파이 주소를 넣는다. 값이 없으면 `localhost`를 쓴다.
- 폰에서 연결할 때는 `firebase.json`의 Firestore와 Auth 에뮬레이터 `host`를 `0.0.0.0`으로 연다. 같은 와이파이의 다른 기기도 들어올 수 있으므로 믿을 수 있는 와이파이에서만 쓴다.

## 2. 콘솔에서 직접 할 것 (사람)

https://console.firebase.google.com 에서 진행한다. 메뉴 이름은 조금 다를 수 있다.

1. **프로젝트 만들기.** 이름은 `naranhae`. Google 애널리틱스는 꺼도 된다. 요금제는 무료인 Spark 그대로 둔다.
2. **Authentication → 로그인 방법**에서 **익명**과 **Google**을 켠다. Google은 지원 이메일을 골라야 한다.
3. **Firestore Database → 데이터베이스 만들기.** 위치는 서울(`asia-northeast3`). 나중에 바꿀 수 없다. 시작 모드는 **프로덕션 모드**. 테스트 모드는 누구나 읽고 쓸 수 있으므로 고르지 않는다.
4. **프로젝트 설정 → 내 앱 → 웹 앱(`</>`) 추가.** 이 앱은 Firebase JS SDK를 쓰므로 iOS, Android가 아니라 웹 앱으로 등록한다.
5. **Hosting → 시작하기.** 콘솔이 안내하는 명령은 실행하지 않아도 된다. 설정은 `firebase.json`에 넣는다.
6. 화면에 나온 `firebaseConfig` 값을 프로젝트 맨 위 폴더의 `.env`에 옮긴다. `AUTH_DOMAIN`은 앱 주소와 같은 `<프로젝트 id>.firebaseapp.com`이어야 한다. 이유는 `docs/WEB.md`에 있다.

```
EXPO_PUBLIC_FIREBASE_API_KEY=
EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN=
EXPO_PUBLIC_FIREBASE_PROJECT_ID=
EXPO_PUBLIC_FIREBASE_APP_ID=
```

Expo 기본 템플릿의 `.gitignore`에는 `.env*.local`만 있다. `.env`를 직접 넣고, 커밋하기 전에 `git check-ignore .env`로 확인한다. 이름만 있고 값이 빈 `.env.example`은 커밋한다.

실제 프로젝트에 연결할 때는 `EXPO_PUBLIC_USE_EMULATOR`를 지우거나 비워 둔다.

이 값들은 앱에 그대로 들어가므로 비밀번호 같은 비밀이 아니다. 데이터를 지키는 것은 보안 규칙이다. 그래도 `.env`는 커밋하지 않는다. 서비스 계정 키(JSON 파일)는 진짜 비밀이며 이 앱에는 필요 없다. 만들지 않는다.

## 3. 규칙 올리기

규칙 테스트가 모두 통과한 뒤에 올린다.

```bash
npx firebase login
npx firebase deploy --only firestore:rules --project <내 프로젝트 id>
```

웹 앱을 올리는 방법은 `docs/WEB.md`의 '올리기'를 따른다.

## 4. 확인

- `.env`를 바꾸면 `npx expo start -c`로 다시 켠다. 올린 웹 앱에는 다시 빌드해서 올려야 반영된다.
- 폰 두 대로 연결한 뒤, 한 명만 결산을 완료하고 상대 폰에 답이 안 보이는지 확인한다.
- 콘솔의 Firestore 화면에서 완료하지 않은 해의 답이 올라와 있지 않은지 확인한다.

## 5. 나중에 iOS 앱으로 만들 때

지금은 하지 않는다.

실제 아이폰의 Expo Go로 확인하려면 컴퓨터(`npx expo login`)와 폰의 Expo Go가 같은 Expo 계정으로 로그인돼 있어야 한다. Expo Go의 SDK 버전도 프로젝트와 같아야 한다.

`.env`는 커밋하지 않으므로 EAS 빌드에는 값이 들어가지 않는다. 같은 네 값을 EAS 환경 변수에 등록한다. 앱에 그대로 들어가는 값이므로 공개 범위는 `secret`으로 두지 않는다.

`EXPO_PUBLIC_USE_EMULATOR`와 `EXPO_PUBLIC_EMULATOR_HOST`는 등록하지 않는다. 등록하면 설치한 앱이 에뮬레이터를 찾는다.
