# PRD — Sleact (Slack Clone)

## 1. 개요

Slack과 유사한 팀 커뮤니케이션 웹 앱. 워크스페이스 단위로 팀을 구성하고, 채널과 DM으로 실시간 메시지를 주고받는다.


---

## 2. 사용자 스토리

| # | As a... | I want to... | So that... |
|---|---------|--------------|------------|
| 1 | 방문자 | 회원가입/로그인 | 서비스를 이용할 수 있다 |
| 2 | 유저 | 워크스페이스를 만들고 팀원을 초대 | 팀 공간을 만들 수 있다 |
| 3 | 유저 | 여러 워크스페이스를 전환 | 여러 팀에 동시에 속할 수 있다 |
| 4 | 워크스페이스 멤버 | 채널을 만들고 메시지를 보낼 수 있다 | 주제별로 대화를 분리할 수 있다 |
| 5 | 워크스페이스 멤버 | 다른 유저에게 DM을 보낼 수 있다 | 1:1 대화를 할 수 있다 |
| 6 | 유저 | 이미지를 채널/DM에 첨부 | 시각 정보를 공유할 수 있다 |
| 7 | 유저 | @닉네임으로 멘션 | 특정 유저의 주의를 끌 수 있다 |
| 8 | 유저 | 실시간으로 새 메시지 수신 | 대화를 실시간으로 볼 수 있다 |
| 9 | 유저 | 팀원의 온라인 상태 확인 | 누가 접속 중인지 알 수 있다 |
| 10 | 유저 | 안 읽은 메시지 수 확인 | 놓친 대화를 파악할 수 있다 |

---

## 3. 핵심 기능 상세

### 3.1 인증

- **회원가입**: 이메일, 닉네임, 비밀번호, 비밀번호 확인
  - 이메일 중복 체크
  - 비밀번호 일치 검증 (프론트)
  - 비밀번호 bcrypt 해싱 후 저장
- **로그인**: 이메일 + 비밀번호, 세션 기반 인증
- **로그아웃**: 세션 제거
- 로그인 상태면 로그인/회원가입 페이지 접근 시 워크스페이스로 리다이렉트

### 3.2 워크스페이스

- **생성**: 이름(표시용) + URL(식별자, slug 형태)
  - 생성자는 자동으로 멤버 + 소유자
  - 기본 채널 `general` 자동 생성
- **멤버 초대**: 이메일로 기존 가입 유저 초대
- **멤버 제거**: 소유자만 가능
- **전환**: 왼쪽 워크스페이스 목록에서 클릭으로 이동

### 3.3 채널

- **생성**: 채널명 입력 (워크스페이스 내 고유)
  - 생성자는 자동으로 채널 멤버
- **멤버 초대**: 이메일로 초대
- **채널 목록**: 내가 속한 채널만 사이드바에 표시
- **메시지 전송**: 텍스트, 이미지
- **메시지 페이지네이션**: 20개씩 로드 (역순, 최신이 아래)
- **무한 스크롤**: 위로 스크롤 시 이전 메시지 추가 로드

### 3.4 다이렉트 메시지 (DM)

- 워크스페이스 멤버 중 아무에게나 DM 가능
- 채널과 동일한 UX (무한 스크롤, 이미지 전송)
- **안 읽은 메시지 수**: 마지막 확인 이후 수신된 메시지 수 뱃지 표시
- DM 목록은 사이드바에 표시

### 3.5 메시지

- **내용**: 텍스트 (멀티라인 지원)
- **@멘션**: `@닉네임` 입력 시 자동완성 드롭다운 (채널 멤버 기준)
- **이미지**: 다중 파일 업로드, 드래그앤드롭 지원
- **날짜 구분선**: 메시지 목록에서 날짜별로 그룹핑 (오늘/어제/날짜)
- **Optimistic UI**: 서버 응답 전 즉시 화면에 표시

### 3.6 실시간

- 채널 새 메시지 → 구독 중인 모든 멤버에게 실시간 전달
- DM 수신 → 해당 유저에게 실시간 전달
- 온라인 상태 → 접속/해제 시 워크스페이스 멤버 전체에게 목록 갱신

---

## 4. 데이터 모델

```
User
  id          INT PK
  email       VARCHAR(30) UNIQUE
  nickname    VARCHAR(30)
  password    VARCHAR(100)  -- bcrypt hash
  createdAt   DATETIME
  updatedAt   DATETIME

Workspace
  id          INT PK
  name        VARCHAR(30) UNIQUE
  url         VARCHAR(30) UNIQUE
  OwnerId     INT FK → User.id
  createdAt   DATETIME
  updatedAt   DATETIME

WorkspaceMember  (User ↔ Workspace 다대다)
  WorkspaceId INT FK
  UserId      INT FK
  createdAt   DATETIME
  updatedAt   DATETIME

Channel
  id          INT PK
  name        VARCHAR(30)
  private     BOOLEAN DEFAULT false
  WorkspaceId INT FK → Workspace.id
  createdAt   DATETIME
  updatedAt   DATETIME

ChannelMember  (User ↔ Channel 다대다)
  ChannelId   INT FK
  UserId      INT FK
  createdAt   DATETIME
  updatedAt   DATETIME

ChannelChat
  id          INT PK
  content     TEXT
  UserId      INT FK → User.id
  ChannelId   INT FK → Channel.id
  createdAt   DATETIME
  updatedAt   DATETIME

DM
  id          INT PK
  content     TEXT
  SenderId    INT FK → User.id
  ReceiverId  INT FK → User.id
  WorkspaceId INT FK → Workspace.id
  createdAt   DATETIME
  updatedAt   DATETIME

Mention
  id          INT PK
  type        ENUM('channel', 'dm')
  ChatId      INT FK
  UserId      INT FK → User.id  -- 멘션 받은 유저
  createdAt   DATETIME
  updatedAt   DATETIME
```

---

## 5. API 명세

> 모든 API는 `/api` prefix. 인증 필요 엔드포인트는 세션 쿠키로 인증.

### 유저
| Method | Path | Auth | 설명 |
|--------|------|------|------|
| GET | /api/users | ✓ | 현재 로그인 유저 정보 |
| POST | /api/users | - | 회원가입 |
| POST | /api/users/login | - | 로그인 |
| POST | /api/users/logout | ✓ | 로그아웃 |
| GET | /api/workspaces/:workspace/users/:id | ✓ | 특정 유저 정보 (워크스페이스 내) |

### 워크스페이스
| Method | Path | Auth | 설명 |
|--------|------|------|------|
| GET | /api/workspaces | ✓ | 내 워크스페이스 목록 |
| POST | /api/workspaces | ✓ | 워크스페이스 생성 |
| GET | /api/workspaces/:workspace/members | ✓ | 멤버 목록 |
| POST | /api/workspaces/:workspace/members | ✓ | 멤버 초대 (이메일) |
| DELETE | /api/workspaces/:workspace/members/:id | ✓ | 멤버 제거 |

### 채널
| Method | Path | Auth | 설명 |
|--------|------|------|------|
| GET | /api/workspaces/:workspace/channels | ✓ | 내가 속한 채널 목록 |
| POST | /api/workspaces/:workspace/channels | ✓ | 채널 생성 |
| GET | /api/workspaces/:workspace/channels/:channel | ✓ | 채널 정보 |
| GET | /api/workspaces/:workspace/channels/:channel/members | ✓ | 채널 멤버 목록 |
| POST | /api/workspaces/:workspace/channels/:channel/members | ✓ | 채널에 멤버 초대 |
| GET | /api/workspaces/:workspace/channels/:channel/chats | ✓ | 메시지 목록 (`?perPage=20&page=1`) |
| POST | /api/workspaces/:workspace/channels/:channel/chats | ✓ | 메시지 전송 |
| POST | /api/workspaces/:workspace/channels/:channel/images | ✓ | 이미지 업로드 (multipart) |

### DM
| Method | Path | Auth | 설명 |
|--------|------|------|------|
| GET | /api/workspaces/:workspace/dms/:id/chats | ✓ | DM 내역 (`?perPage=20&page=1`) |
| POST | /api/workspaces/:workspace/dms/:id/chats | ✓ | DM 전송 |
| POST | /api/workspaces/:workspace/dms/:id/images | ✓ | 이미지 DM 전송 |
| GET | /api/workspaces/:workspace/dms/:id/unreads | ✓ | 안 읽은 메시지 수 (`?after=timestamp`) |

### 응답 형식
```json
// 에러
{ "message": "에러 메시지" }

// 유저 객체
{
  "id": 1,
  "email": "user@example.com",
  "nickname": "홍길동",
  "Workspaces": [{ "id": 1, "name": "팀A", "url": "team-a" }]
}

// 메시지 객체 (ChannelChat)
{
  "id": 1,
  "content": "안녕하세요",
  "UserId": 1,
  "User": { "id": 1, "email": "...", "nickname": "홍길동" },
  "ChannelId": 1,
  "Channel": { "id": 1, "name": "general", "WorkspaceId": 1 },
  "createdAt": "2024-01-01T00:00:00.000Z"
}
```

---

## 6. WebSocket 명세

**라이브러리**: Socket.io  
**네임스페이스**: `/ws-{workspaceUrl}` (워크스페이스별 격리)

### 클라이언트 → 서버
| 이벤트 | 데이터 | 설명 |
|--------|--------|------|
| `login` | `{ id: number, channels: number[] }` | 접속 시 유저 ID와 참여 채널 목록 |

### 서버 → 클라이언트
| 이벤트 | 데이터 | 설명 |
|--------|--------|------|
| `onlineList` | `number[]` | 현재 온라인 유저 ID 배열 |
| `message` | `IChat` | 채널 새 메시지 |
| `dm` | `IDM` | 새 DM |

---

## 7. UI 화면 명세

### 라우팅 구조
```
/login                     로그인
/signup                    회원가입
/workspace/:workspace/channel/:channel   채널
/workspace/:workspace/dm/:id             DM
```

### 공통 레이아웃 (인증 후)
```
┌──────────────────────────────────────────┐
│ [WS아이콘] [워크스페이스명]    [유저메뉴] │  ← 상단 헤더
├───────────┬──────────────────────────────┤
│ Channels  │                              │
│  # general│                              │
│  # random │     채널/DM 콘텐츠 영역       │
│           │                              │
│ Direct    │                              │
│  @ 홍길동 │                              │
│           │                              │
└───────────┴──────────────────────────────┘
```

### 채널/DM 페이지
```
┌─────────────────────────────┐
│  # channel-name             │  ← 채널명
├─────────────────────────────┤
│  [날짜 구분선]               │
│  [아바타] 홍길동 오후 3:00   │
│  메시지 내용                 │
│  ...                        │  ← 메시지 목록 (무한 스크롤)
├─────────────────────────────┤
│  [입력창 + 전송버튼]         │  ← ChatBox
└─────────────────────────────┘
```

### 주요 모달
- 워크스페이스 생성
- 워크스페이스 멤버 초대
- 채널 생성
- 채널 멤버 초대

---

## 8. 기술 스택

### 백엔드
- Node.js + Express.js
- TypeScript
- MySQL 8.x + Sequelize v6
- Socket.io v4
- Passport.js (Local Strategy) + express-session
- bcrypt, multer, cors, helmet, hpp, morgan, dotenv

### 프론트엔드
- React 18 + TypeScript
- SWR v2 (데이터 패칭)
- Axios (HTTP)
- Emotion (CSS-in-JS)
- React Router DOM v6
- socket.io-client v4
- react-mentions (멘션 입력)

---

## 9. 비기능 요구사항

- 메시지 페이지네이션은 반드시 서버사이드 (DB limit/offset)
- 이미지 파일은 서버의 `/uploads` 디렉토리에 저장, 정적 서빙
- 비밀번호는 절대 평문 저장 금지
- CORS: 프론트 출처만 허용, credentials 포함
- 세션은 서버 메모리 스토어 (개발 환경)
