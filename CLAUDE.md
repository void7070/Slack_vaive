# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

# CLAUDE.md — Sleact 프로젝트

## 프로젝트 목표

Slack 클론 앱을 처음부터 구현한다. 전체 요구사항은 `PRD.md` 참조.

이 저장소는 **모노레포가 아니다**: `back/`(백엔드)와 `front/`(프론트엔드)는
각자 독립된 `package.json`을 가진 별도 프로젝트다. 의존성 설치·명령 실행은 반드시
해당 디렉토리 안에서 한다 (루트에는 `package.json`이 없다).

---

## 개발 명령어

> 백엔드와 프론트를 **각각 별도 터미널**에서 실행한다. 둘 다 떠 있어야 앱이 동작한다.

### 백엔드 (`back/`)
```bash
cd back
npm install
npm run dev      # nodemon + ts-node, 포트 3095, 코드 변경 시 자동 재시작
npm run build    # tsc → dist/
npm start        # node dist/app.js (build 선행 필요)
```

### 프론트엔드 (`front/`)
```bash
cd front
npm install
npm run dev         # webpack-dev-server, 포트 3090
npm run build       # webpack production 빌드 → dist/
npm run type-check  # tsc --noEmit (타입 검사만, 출력 없음)
```

### 사전 준비 (최초 1회)
- **MySQL 8.x** 실행 + `sleact` 데이터베이스 생성: `CREATE DATABASE sleact;`
  (테이블은 서버 기동 시 `sequelize.sync()`가 자동 생성 — 마이그레이션 없음)
- `back/.env` 파일 생성:
  ```env
  COOKIE_SECRET=아무_랜덤_문자열
  MYSQL_PASSWORD=MySQL_root_비밀번호
  ```
  DB 접속 정보(user=`root`, db=`sleact`, host=`127.0.0.1`)는 `back/config/config.js`에 하드코딩.

### 테스트
자동화 테스트 프레임워크는 **없다**. 검증은 `npm run type-check`(프론트) /
`npm run build`(백엔드)로 타입 컴파일을 확인하고, 두 서버를 띄워 수동 확인한다.

---

## 구현된 아키텍처 (as-built)

설계 명세는 `PRD.md`·`API_CONTRACT.md`에 있고, 아래는 실제 코드에서만 드러나는 사실들이다.

### 두 프로세스가 어떻게 통신하나
- 프론트(`:3090`)는 webpack devServer **프록시**로 `/api`·`/uploads`·`/socket.io`를
  백엔드(`:3095`)에 넘긴다 (`front/webpack.config.ts`). 동시에 axios `baseURL`도
  `http://localhost:3095` 직접 지정(`client.tsx`) — 두 경로 모두 존재.
- 세션 쿠키 기반 인증이라 **CORS `credentials: true`** + axios `withCredentials: true`가 필수.
  백엔드 CORS origin은 `http://localhost:3090`로 고정(`app.ts`, `socket.ts` 양쪽).

### 백엔드 (`back/`)
- 진입점 `app.ts`: passport→socket→(helmet/hpp/morgan는 production만)→cors→body→
  `/uploads` 정적 서빙→session→passport→라우트→전역 에러 핸들러(500 + `{message}`) 순.
- `app.set('io', io)`로 Socket.io 인스턴스를 라우트에서 `req.app.get('io')`로 꺼내 emit한다.
  채팅/이미지 POST 라우트가 직접 `io.of('/ws-{url}').emit('message'|'dm', ...)` 호출.
- **모델 관계의 진실 원천은 `models/index.ts`** (associations + join 테이블
  `WorkspaceMember`/`ChannelMember` 정의). 별칭 주의: `Workspace.Members`,
  `User.Workspaces`, `User.Channels`, `Channel.Members`, DM은 `Sender`/`Receiver`.
- 라우트는 `Router({ mergeParams: true })` — `channels.ts`/`dms.ts`가 부모 경로의
  `:workspace`를 읽어야 하므로 필수. URL의 `:workspace`는 workspace **url(slug)**,
  `:channel`은 채널 **name**으로 조회한다(둘 다 id 아님).
- 이미지 업로드: multer `diskStorage`로 `back/uploads/`에 저장, **파일명을
  ChannelChat.content에 그대로 저장**(별도 이미지 테이블 없음). 파일당 5MB, 최대 10개.
- 페이지네이션: `ORDER BY createdAt DESC` + `limit/offset`, User·Channel eager load.

### Socket.io (`socket.ts`)
- 동적 네임스페이스 `io.of(/^\/ws-.+$/)`로 워크스페이스별 격리.
- 온라인 추적은 **네임스페이스별 Map**: `namespaceMaps: Map<nspName, Map<socketId, userId>>`
  (워크스페이스 간 온라인 목록 누수 방지). `login` 수신 시 채널마다
  `socket.join('channel-{id}')`.

### 프론트엔드 (`front/`)
- webpack 경로 alias: `@pages @layouts @components @hooks @utils @typings`
  (import 시 상대경로 대신 사용). babel 기반 빌드 + `fork-ts-checker`로 타입 검사 병행.
- 라우팅은 `client.tsx`→`@layouts/App`에서 시작. 빌드 도구는 webpack이며 CRA/Vite 아님.
- 공유 타입의 진실 원천은 `front/typings/db.ts` (백엔드 응답이 이 형태를 따름).

---


## 에이전트 팀 구조

이 프로젝트는 **팀 리드 1명 + teammate 4명** 구조로 운영한다.

```
팀 리드 (이 CLAUDE.md 기준)
├── 백엔드 teammate  → back/ 구현   (back/CLAUDE.md 자동 로드)
├── 프론트 teammate  → front/ 구현  (front/CLAUDE.md 자동 로드)
├── 감시 teammate    → 진행 상황 모니터링 (monitor/CLAUDE.md 자동 로드)
└── 검수 teammate    → 코드 리뷰        (reviewer/CLAUDE.md 자동 로드)
```

### 팀 리드 역할
1. PRD.md 읽고 작업을 백엔드/프론트엔드로 분리
2. **API 계약 먼저 확정** — 두 teammate가 공유할 타입/엔드포인트 명세를 `API_CONTRACT.md`로 작성
3. 백엔드/프론트 teammate에게 구현 할당, API 계약 확정 후 병렬 진행
4. 감시 teammate는 구현 시작과 동시에 활성화
5. 검수 teammate는 각 구현 단계 완료 시마다 호출
6. 통합 확인 및 충돌 해소

### teammate 간 조율 원칙
- **API 계약 우선**: 계약 확정 전까지 프론트 teammate는 API 모킹으로 선진행
- **타입 공유**: `front/typings/db.ts`가 프론트/백 공유 타입의 진실 원천
- **작업 범위 엄수**: 백엔드 teammate는 `back/`만, 프론트 teammate는 `front/`만 수정
- **감시 → 팀 리드 보고**: 블로커/이탈 감지 시 즉시 팀 리드에게 알림
- **검수 → 구현 teammate에게 직접 피드백**: 수정 사항은 해당 teammate가 직접 처리
- **충돌 시**: 팀 리드가 중재, PRD.md가 최종 기준

---

## 프로젝트 구조 (빌드 대상)

```
sleact-vaive/
├── back/              ← 백엔드 에이전트 작업 영역
│   ├── CLAUDE.md
│   ├── package.json
│   ├── app.ts (or app.js)
│   ├── socket.ts
│   ├── models/
│   ├── routes/
│   ├── config/
│   ├── passport/
│   └── uploads/
├── front/             ← 프론트엔드 에이전트 작업 영역
│   ├── CLAUDE.md
│   ├── package.json
│   ├── webpack.config.ts
│   ├── client.tsx
│   ├── index.html
│   ├── pages/
│   ├── layouts/
│   ├── components/
│   ├── hooks/
│   ├── typings/
│   └── utils/
├── PRD.md                 ← 요구사항 (진실의 원천)
└── CLAUDE.md              ← 이 파일
```

---

## 기술 스택 결정사항


| 영역 | 기술 |
|------|------|------|
| 백엔드 | Express + TypeScript |
| ORM | Sequelize v6 |
| DB | MySQL 8.x | 
| 실시간 | Socket.io v4 |
| 인증 | Passport.js Local + express-session |
| 프론트 | React 18 + TypeScript |
| 데이터 패칭 | SWR v2 |
| 스타일 | Emotion |
| 번들러 | Webpack 5 | 


---

## 코딩 컨벤션

- TypeScript strict mode 사용
- 함수형 컴포넌트만 사용 (클래스 컴포넌트 금지)
- 주석은 WHY가 비명백할 때만 작성, WHAT 설명 주석 금지
- 파일명: 컴포넌트/페이지는 PascalCase, 유틸/훅은 camelCase
- API 호출은 반드시 axios + SWR 패턴으로 (직접 fetch 금지)
- 에러 처리: try/catch보다 SWR의 onError, axios interceptor 활용
- 새 기능 구현 시 먼저 타입 정의 후 구현

---

## 핵심 구현 패턴

### Optimistic UI (메시지 전송)
```typescript
// 서버 응답 전 즉시 로컬 상태에 추가
mutate((prev) => {
  prev?.[0].unshift(optimisticMessage);
  return prev ? [...prev] : prev;
}, false);
await axios.post(url, { content });
mutate(); // 서버 데이터로 재검증
```

### SWR Infinite 스크롤
```typescript
const { data, setSize } = useSWRInfinite<IChat[]>(
  (index) => `/api/workspaces/${workspace}/channels/${channel}/chats?perPage=20&page=${index + 1}`,
  fetcher
);
// 스크롤 상단 도달 시 setSize(size + 1)
```

### Socket 연결 (워크스페이스별 격리)
```typescript
// hooks/useSocket.ts
const socketMap = new Map<string, Socket>();
const useSocket = (workspace: string) => {
  if (!socketMap.has(workspace)) {
    socketMap.set(workspace, io(`/ws-${workspace}`, { transports: ['websocket'] }));
  }
  return socketMap.get(workspace);
};
```

### 날짜 섹션 그룹핑
```typescript
// utils/makeSection.ts
// IChat[] → { [date: string]: IChat[] } 형태로 변환
// 오늘: 'HH:MM', 어제: '어제', 이전: 'YYYY-MM-DD'
```

---

## 작업 순서 권장

1. **팀 리드**: `API_CONTRACT.md` 작성 (공유 타입 + 엔드포인트 확정)
2. **백엔드 teammate** + **프론트 teammate**: 병렬 구현 시작
   - 백엔드: DB 모델 → 인증 → API 라우트 → Socket
   - 프론트: 타입 정의 → 레이아웃 → 페이지 → 컴포넌트
3. **감시 teammate**: 2번과 동시에 활성화, 진행 상황 지속 모니터링
4. **검수 teammate**: 각 구현 단계(모델 완료 / API 완료 / 컴포넌트 완료 등) 마다 호출
5. **팀 리드**: 최종 통합 확인, 누락 기능 보완

---

## 금지사항

- `console.log` 디버그 코드 커밋
- 하드코딩된 비밀번호, API 키 (`.env` 사용)
- 요구사항에 없는 기능 추가 (gold plating 금지)
