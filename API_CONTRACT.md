# API_CONTRACT.md — Sleact 공유 계약

> 백엔드 teammate와 프론트엔드 teammate가 공유하는 타입·엔드포인트 명세.
> PRD.md 섹션 5·6·4를 기반으로 팀 리드가 확정. **이 파일이 진실의 원천.**

---

## 1. 공유 타입

```typescript
// front/typings/db.ts 에 정의, 백엔드 응답이 이 형태를 따름

export interface IUser {
  id: number;
  email: string;
  nickname: string;
  Workspaces: IWorkspace[];
}

export interface IUserWithOnline extends IUser {
  online: boolean;
}

export interface IWorkspace {
  id: number;
  name: string;
  url: string;
  OwnerId: number;
}

export interface IChannel {
  id: number;
  name: string;
  private: boolean;
  WorkspaceId: number;
}

export interface IChat {
  id: number;
  UserId: number;
  User: IUser;
  content: string;
  createdAt: Date;
  ChannelId: number;
  Channel: IChannel;
}

export interface IDM {
  id: number;
  SenderId: number;
  Sender: IUser;
  ReceiverId: number;
  Receiver: IUser;
  content: string;
  createdAt: Date;
}
```

---

## 2. 에러 응답 형식

```json
{ "message": "에러 메시지 문자열" }
```

HTTP 상태코드 기준:
- `400` — 잘못된 입력 (검증 실패, 중복 등)
- `401` — 인증 안 됨 (세션 없음)
- `403` — 권한 없음
- `404` — 리소스 없음
- `500` — 서버 내부 오류

---

## 3. 유저 API

### GET /api/users
- Auth: 필요 (세션)
- 응답 200: `IUser` (Workspaces 포함)
- 응답 401: 로그인 안 된 경우 `false` 반환 (401 아님 — 프론트에서 `!data`로 판단)

### POST /api/users
- Auth: 불필요
- 요청 body: `{ email: string, nickname: string, password: string }`
- 응답 200: `"ok"`
- 응답 400: `{ message: "이미 사용 중인 이메일입니다." }` (중복 이메일)

### POST /api/users/login
- Auth: 불필요
- 요청 body: `{ email: string, password: string }`
- 응답 200: `IUser` (Workspaces 포함)
- 응답 401: `{ message: "이메일 또는 비밀번호가 틀렸습니다." }`

### POST /api/users/logout
- Auth: 필요
- 응답 200: `"ok"`

### GET /api/workspaces/:workspace/users/:id
- Auth: 필요
- 응답 200: `IUser`
- 응답 404: `{ message: "없는 사용자입니다." }`

---

## 4. 워크스페이스 API

### GET /api/workspaces
- Auth: 필요
- 응답 200: `IWorkspace[]`

### POST /api/workspaces
- Auth: 필요
- 요청 body: `{ workspace: string, url: string }`
  - `workspace`: 표시 이름
  - `url`: slug (식별자)
- 응답 200: `IWorkspace`
- 응답 400: `{ message: "워크스페이스 이름 또는 URL이 이미 사용 중입니다." }`
- 사이드 이펙트:
  1. 생성자를 WorkspaceMember에 추가
  2. 채널 `general` 자동 생성
  3. 생성자를 ChannelMember(general)에 추가

### GET /api/workspaces/:workspace/members
- Auth: 필요
- `:workspace` = workspace URL (slug)
- 응답 200: `IUser[]`

### POST /api/workspaces/:workspace/members
- Auth: 필요
- 요청 body: `{ email: string }`
- 응답 200: `"ok"`
- 응답 404: `{ message: "존재하지 않는 사용자입니다." }`

### DELETE /api/workspaces/:workspace/members/:id
- Auth: 필요 (소유자만)
- 응답 200: `"ok"`
- 응답 403: `{ message: "권한이 없습니다." }`

---

## 5. 채널 API

### GET /api/workspaces/:workspace/channels
- Auth: 필요
- 응답 200: `IChannel[]` (내가 속한 채널만)

### POST /api/workspaces/:workspace/channels
- Auth: 필요
- 요청 body: `{ name: string }`
- 응답 200: `IChannel`
- 사이드 이펙트: 생성자를 ChannelMember에 자동 추가

### GET /api/workspaces/:workspace/channels/:channel
- Auth: 필요
- `:channel` = channel name
- 응답 200: `IChannel`

### GET /api/workspaces/:workspace/channels/:channel/members
- Auth: 필요
- 응답 200: `IUser[]`

### POST /api/workspaces/:workspace/channels/:channel/members
- Auth: 필요
- 요청 body: `{ email: string }`
- 응답 200: `"ok"`
- 응답 404: `{ message: "존재하지 않는 사용자입니다." }`

### GET /api/workspaces/:workspace/channels/:channel/chats
- Auth: 필요
- 쿼리: `?perPage=20&page=1`
- 응답 200: `IChat[]` (User 포함 eager load, DESC 순서)
- 페이지네이션: `LIMIT perPage OFFSET (page-1)*perPage ORDER BY createdAt DESC`

### POST /api/workspaces/:workspace/channels/:channel/chats
- Auth: 필요
- 요청 body: `{ content: string }`
- 응답 200: `"ok"`
- 사이드 이펙트: socket.io `message` 이벤트 emit (해당 워크스페이스 네임스페이스)

### POST /api/workspaces/:workspace/channels/:channel/images
- Auth: 필요
- 요청: multipart/form-data, field name: `image`, 복수 파일 가능
- 응답 200: `"ok"`
- 사이드 이펙트: 각 이미지를 별도 ChannelChat으로 저장 + socket emit

---

## 6. DM API

### GET /api/workspaces/:workspace/dms/:id/chats
- Auth: 필요
- `:id` = 상대방 UserId
- 쿼리: `?perPage=20&page=1`
- 응답 200: `IDM[]` (Sender, Receiver 포함 eager load, DESC 순서)

### POST /api/workspaces/:workspace/dms/:id/chats
- Auth: 필요
- 요청 body: `{ content: string }`
- 응답 200: `"ok"`
- 사이드 이펙트: socket.io `dm` 이벤트 emit

### POST /api/workspaces/:workspace/dms/:id/images
- Auth: 필요
- 요청: multipart/form-data, field name: `image`
- 응답 200: `"ok"`

### GET /api/workspaces/:workspace/dms/:id/unreads
- Auth: 필요
- 쿼리: `?after=<timestamp ISO string>`
- 응답 200: `number` (안 읽은 메시지 수)

---

## 7. Socket.io 명세

**네임스페이스 패턴**: `/ws-{workspaceUrl}`  
(예: workspace url이 `sleact`이면 `/ws-sleact`)

### 클라이언트 → 서버

| 이벤트 | 페이로드 | 설명 |
|--------|----------|------|
| `login` | `{ id: number, channels: number[] }` | 접속 시 userId + 참여 채널 ID 배열 |

### 서버 → 클라이언트

| 이벤트 | 페이로드 | 설명 |
|--------|----------|------|
| `onlineList` | `number[]` | 현재 온라인 userId 배열 (접속/해제마다 emit) |
| `message` | `IChat` | 채널 새 메시지 (User, Channel 포함) |
| `dm` | `IDM` | 새 DM (Sender, Receiver 포함) |

### 서버 내부 구현 지침
```
onlineMap: Map<socketId, userId>  // 온라인 상태 추적
login 이벤트 수신 시:
  - onlineMap.set(socket.id, data.id)
  - nsp.emit('onlineList', [...onlineMap.values()])
disconnect 시:
  - onlineMap.delete(socket.id)
  - nsp.emit('onlineList', [...onlineMap.values()])
```

---

## 8. 환경 / 서버 설정

| 항목 | 값 |
|------|-----|
| 백엔드 포트 | `3095` |
| 프론트 포트 | `3090` |
| CORS origin | `http://localhost:3090` |
| CORS credentials | `true` |
| Axios baseURL | `http://localhost:3095` |
| Axios withCredentials | `true` |
| 이미지 업로드 경로 | `back/uploads/` |
| 이미지 정적 서빙 경로 | `/uploads` |

---

## 9. 구현 체크포인트 (팀 리드용)

- [ ] **Phase 1**: 백엔드 DB 모델 + 인증 완료 → 검수 teammate 호출
- [ ] **Phase 2**: 백엔드 API 라우트 전체 완료 → 검수 teammate 호출
- [ ] **Phase 3**: 프론트 레이아웃 + 페이지 완료 → 검수 teammate 호출
- [ ] **Phase 4**: 최종 통합 확인 → 검수 teammate 최종 리뷰
