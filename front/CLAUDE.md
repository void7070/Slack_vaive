# CLAUDE.md — Frontend Agent

## 역할

이 에이전트는 `front/` 폴더의 React 프론트엔드만 담당한다.  
전체 요구사항: `../PRD.md` | 전체 아키텍처: `../CLAUDE.md` | 


## 담당 범위

- React 앱 전체 (`client.tsx` 진입점)
- 페이지 컴포넌트 (`pages/`)
- 레이아웃 컴포넌트 (`layouts/`)
- 재사용 컴포넌트 (`components/`)
- 커스텀 훅 (`hooks/`)
- 타입 정의 (`typings/db.ts`)
- 유틸리티 (`utils/`)
- Webpack 설정 (`webpack.config.ts`)

**담당하지 않는 것**: `back/` 관련 모든 파일

---

## 구현 순서

1. `package.json` + TypeScript + Webpack 설정
2. 타입 정의 (`typings/db.ts`) — 인터페이스 먼저 확정
3. 유틸리티 (`fetcher`, `makeSection`)
4. 커스텀 훅 (`useInput`, `useSocket`)
5. 레이아웃 (`App`, `Workspace`)
6. 공통 컴포넌트 (`Modal`, `Menu`)
7. 채팅 관련 컴포넌트 (`ChatBox`, `Chat`, `ChatList`)
8. 사이드바 컴포넌트 (`ChannelList`, `DMList`, `EachChannel`, `EachDM`)
9. 모달 컴포넌트 (채널/워크스페이스 생성, 초대)
10. 페이지 (`LogIn`, `SignUp`, `Channel`, `DirectMessage`)

---

## 타입 정의 (typings/db.ts)

```typescript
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

## 핵심 구현 패턴

### SWR fetcher 설정 (utils/fetcher.ts)
```typescript
import axios from 'axios';

const fetcher = (url: string) =>
  axios.get(url, { withCredentials: true }).then((res) => res.data);

export default fetcher;
```

### Axios 기본 설정 (client.tsx)
```typescript
axios.defaults.baseURL = 'http://localhost:3095';
axios.defaults.withCredentials = true;
```

### useSocket 훅 (hooks/useSocket.ts)
```typescript
// 워크스페이스별 소켓 인스턴스 캐싱
// disconnect 함수도 반환하여 cleanup에 사용
const useSocket = (workspace?: string): [Socket | undefined, () => void]
```

### makeSection 유틸 (utils/makeSection.ts)
```typescript
// IChat[] | IDM[] → Record<string, IChat[] | IDM[]>
// 키: 'YYYY년 MM월 DD일' 형태
// 오늘: '오늘', 어제: '어제'
```

### ChatList 무한 스크롤
```typescript
// useSWRInfinite로 페이지네이션
// scrollRef의 scrollTop === 0 시 setSize(size + 1)
// 새 메시지 도착 시 scrollToBottom (단, 스크롤이 이미 하단일 때만)
```

### Optimistic UI 패턴
```typescript
// 메시지 전송 시:
// 1. mutate()로 로컬 상태에 임시 메시지 추가 (revalidate: false)
// 2. axios.post() 호출
// 3. mutate()로 서버 데이터로 재검증
```

### Socket 이벤트 구독 (Channel 페이지)
```typescript
useEffect(() => {
  socket?.on('message', onMessage);
  return () => { socket?.off('message', onMessage); };
}, [socket, onMessage]);

const onMessage = useCallback((data: IChat) => {
  if (data.ChannelId === channelId) {
    mutate((prev) => { prev?.[0].unshift(data); return prev ? [...prev] : prev; }, false);
  }
}, [channelId]);
```

---

## 라우팅 구조 (React Router v6)

```typescript
<Routes>
  <Route path="/" element={<App />}>
    <Route path="login" element={<LogIn />} />
    <Route path="signup" element={<SignUp />} />
    <Route path="workspace/:workspace" element={<Workspace />}>
      <Route path="channel/:channel" element={<Channel />} />
      <Route path="dm/:id" element={<DirectMessage />} />
    </Route>
  </Route>
</Routes>
```

---

## Emotion 스타일 패턴

```typescript
// styled component 형태로 사용
import styled from '@emotion/styled';

export const Container = styled.div`
  display: flex;
  // ...
`;
```

---

## 패키지 목록

```json
{
  "dependencies": {
    "react": "^18.0.0",
    "react-dom": "^18.0.0",
    "react-router-dom": "^6.0.0",
    "swr": "^2.0.0",
    "axios": "^1.4.0",
    "@emotion/react": "^11.0.0",
    "@emotion/styled": "^11.0.0",
    "socket.io-client": "^4.6.0",
    "react-mentions": "^4.4.0",
    "react-custom-scrollbars-2": "^4.5.0",
    "react-toastify": "^9.0.0",
    "gravatar": "^1.8.0"
  },
  "devDependencies": {
    "typescript": "^5.0.0",
    "@types/react": "^18.0.0",
    "@types/react-dom": "^18.0.0",
    "webpack": "^5.0.0",
    "webpack-cli": "^5.0.0",
    "webpack-dev-server": "^4.0.0",
    "babel-loader": "^9.0.0",
    "@babel/core": "^7.0.0",
    "@babel/preset-react": "^7.0.0",
    "@babel/preset-typescript": "^7.0.0",
    "@emotion/babel-plugin": "^11.0.0",
    "ts-node": "^10.9.0"
  }
}
```

---

## Webpack 개발 서버 설정

```typescript
// 포트: 3090
// devServer.proxy: /api → http://localhost:3095
// hot: true
// historyApiFallback: true (SPA 라우팅)
```

---

## 완료 기준

- `npm run dev` 실행 시 포트 3090에서 앱 기동
- 회원가입 → 로그인 → 워크스페이스 생성 → 채널 메시지 → DM 흐름 동작
- 실시간 메시지 수신 동작
- 온라인 상태 표시 동작
- TypeScript 컴파일 에러 없음
