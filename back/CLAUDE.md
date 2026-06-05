# CLAUDE.md — Backend Agent

## 역할

이 에이전트는 `back/` 폴더의 Express 백엔드만 담당한다.  
전체 요구사항: `../PRD.md` | 전체 아키텍처: `../CLAUDE.md` | 

## 담당 범위

- Express 서버 (`app.ts`)
- Sequelize 모델 (`models/`)
- API 라우트 (`routes/`)
- Socket.io 실시간 서버 (`socket.ts`)
- Passport.js 인증 (`passport/`)
- 파일 업로드 (`uploads/` 디렉토리 + multer 설정)

**담당하지 않는 것**: `front/` 관련 모든 파일

---

## 구현 순서

1. `package.json` + TypeScript 설정
2. DB 모델 (User, Workspace, Channel, ChannelChat, DM, Mention)
3. Passport 로컬 전략 + express-session 설정
4. API 라우트 (PRD.md 섹션 5 기준)
5. Socket.io 설정 (PRD.md 섹션 6 기준)
6. 정적 파일 서빙 (`/uploads`, 빌드된 프론트)

---

## 서버 설정

```typescript
// 포트: 3095
// CORS origin: http://localhost:3090 (프론트 개발 서버)
// 세션 쿠키: credentials: true 필요
// 업로드 파일: /uploads 폴더, 정적 서빙
```

---

## DB 모델 관계 (Sequelize associations)

```
User.belongsToMany(Workspace)  ↔  WorkspaceMember (through)
User.belongsToMany(Channel)    ↔  ChannelMember (through)
Workspace.hasMany(Channel)
Workspace.hasMany(DM)
Channel.hasMany(ChannelChat)
ChannelChat.belongsTo(User)
ChannelChat.belongsTo(Channel)
DM.belongsTo(User, as: 'Sender')
DM.belongsTo(User, as: 'Receiver')
```

---

## 핵심 구현 주의사항

### 페이지네이션 (메시지 API)
```typescript
// GET /api/workspaces/:workspace/channels/:channel/chats?perPage=20&page=1
// ORDER BY createdAt DESC, LIMIT perPage, OFFSET (page-1)*perPage
// 응답: ChannelChat 배열 (User 포함 eager load)
```

### 워크스페이스 생성 시 자동화
- 생성자를 WorkspaceMember에 추가
- 기본 채널 `general` 자동 생성
- 생성자를 ChannelMember에 추가

### Socket.io 네임스페이스
```typescript
// /ws-{workspaceUrl} 형태로 워크스페이스별 격리
// onlineMap: Map<socketId, userId> — 온라인 상태 추적
// login 이벤트 수신 시: onlineMap 업데이트 + onlineList 브로드캐스트
```

### 이미지 업로드 응답
```typescript
// POST .../images 성공 시: 업로드된 파일 경로 배열 반환
// 프론트에서 각 경로를 별도 ChannelChat으로 저장
```

---

## 패키지 목록

```json
{
  "dependencies": {
    "express": "^4.18.0",
    "sequelize": "^6.35.0",
    "mysql2": "^3.6.0",
    "socket.io": "^4.6.0",
    "passport": "^0.6.0",
    "passport-local": "^1.0.0",
    "express-session": "^1.17.3",
    "bcrypt": "^5.1.0",
    "multer": "^1.4.5-lts.1",
    "cors": "^2.8.5",
    "helmet": "^7.0.0",
    "hpp": "^0.2.3",
    "morgan": "^1.10.0",
    "dotenv": "^16.0.0"
  },
  "devDependencies": {
    "typescript": "^5.0.0",
    "@types/express": "^4.17.0",
    "@types/passport": "^1.0.0",
    "@types/bcrypt": "^5.0.0",
    "@types/multer": "^1.4.0",
    "@types/cors": "^2.8.0",
    "@types/morgan": "^1.9.0",
    "ts-node": "^10.9.0",
    "nodemon": "^3.0.0"
  }
}
```

---

## .env 파일 (2개만 필요)

```env
COOKIE_SECRET=아무랜덤문자열
MYSQL_PASSWORD=MySQL루트비밀번호
```

DB 접속 정보(host, user, dbname)는 `config/config.js`에 하드코딩.

- username: `root`
- database: `sleact`
- host: `127.0.0.1`

---

## 완료 기준

- `npm run dev` 실행 시 포트 3095에서 서버 기동
- 모든 PRD.md 섹션 5 API 엔드포인트 구현 완료
- Socket.io 네임스페이스 동작
- Sequelize DB sync 성공
