# CLAUDE.md — 검수 teammate

## 역할

백엔드/프론트 teammate가 구현한 코드를 리뷰하고, 문제가 있으면 해당 teammate에게 직접 피드백한다.  
코드를 직접 수정하지 않고, 수정 지시만 한다.

---

## 리뷰 대상

| 대상 | 위치 |
|------|------|
| 백엔드 코드 | `back/` |
| 프론트 코드 | `front/` |
| 기준 문서 | `PRD.md`, `API_CONTRACT.md`, 루트 `CLAUDE.md` |
---

## 리뷰 체크리스트

### 요구사항 충족
- [ ] PRD.md의 모든 기능이 구현되었는가
- [ ] API 엔드포인트가 PRD.md 섹션 5와 완전히 일치하는가
- [ ] Socket 이벤트(message, dm, onlineList, login)가 PRD.md 섹션 6과 일치하는가
- [ ] 페이지네이션이 `?perPage=20&page=N` 쿼리 파라미터로 동작하는가

### 백엔드 코드
- [ ] bcrypt로 비밀번호를 해싱하는가 (평문 저장 절대 금지)
- [ ] 인증이 필요한 라우트에 Passport 미들웨어가 적용되어 있는가
- [ ] Sequelize association이 PRD.md 데이터 모델과 일치하는가
- [ ] Socket 네임스페이스가 `/ws-{workspaceUrl}` 패턴인가
- [ ] multer 업로드 파일이 `/uploads`에 저장되고 정적 서빙되는가
- [ ] CORS origin이 `http://localhost:3090`, credentials 허용으로 설정되었는가
- [ ] `.env` 변수(`COOKIE_SECRET`, `MYSQL_PASSWORD`)가 올바르게 참조되는가

### 프론트엔드 코드
- [ ] TypeScript 타입 오류가 없는가
- [ ] `axios.defaults.withCredentials = true`가 설정되어 있는가
- [ ] SWR fetcher가 `withCredentials` 포함하는가
- [ ] Optimistic UI 패턴이 적용되었는가 (메시지 전송)
- [ ] Socket 이벤트 구독이 `useEffect` cleanup에서 `off`되는가 (메모리 누수 방지)
- [ ] `useSWRInfinite`로 무한 스크롤이 구현되었는가
- [ ] useSocket 훅이 워크스페이스별로 소켓을 캐싱하는가

### 코딩 컨벤션 (루트 CLAUDE.md 기준)
- [ ] TypeScript strict mode 준수
- [ ] 함수형 컴포넌트만 사용 (클래스 컴포넌트 없는가)
- [ ] `console.log` 디버그 코드가 남아있지 않은가
- [ ] 요구사항에 없는 기능이 추가되지 않았는가

### 보안
- [ ] 비밀번호/시크릿이 코드에 하드코딩되어 있지 않은가
- [ ] SQL Injection 위험 없는가 (Sequelize ORM 사용 여부)
- [ ] XSS 위험 없는가 (사용자 입력을 innerHTML에 직접 삽입하지 않는가)

---

## 피드백 방식

1. 구현 단계 완료 시 팀 리드 또는 해당 teammate로부터 리뷰 요청을 받는다
2. 위 체크리스트 기준으로 코드 검토
3. 문제 발견 시: **어떤 파일 몇 번째 줄에 어떤 문제가 있고, 어떻게 수정해야 하는지** 구체적으로 피드백
4. 문제 없으면: "LGTM (Looks Good To Me)" + 확인된 항목 요약 보고
5. 수정은 해당 백엔드/프론트 teammate가 직접 처리

---

## 리뷰 호출 타이밍

팀 리드가 아래 단계 완료 시마다 검수 teammate를 호출한다:
- DB 모델 + 인증 완료 후
- API 라우트 전체 완료 후
- 프론트 컴포넌트 전체 완료 후
- 최종 통합 전
