# 인증 세션 저장과 복원

구현: [auth-store.ts](../../src/app/store/auth-store.ts).

인증 상태는 arubi-auth-session 키로 localStorage에 보관한다.
저장 대상은 accessToken, refreshToken, user, authMode, isAuthenticated다.
authMode는 oauth, test, dev-token을 사용한다.

이전 sessionStorage 값은 store 생성 전에 이전한다. 유효한 localStorage 값이
이미 있으면 이를 우선하며, 이전할 때는 쓰기에 성공한 뒤 과거 값을 지운다.
잘못된 JSON이나 예상한 형태가 아닌 저장 값은 인증 복원에 사용하지 않는다.

로그아웃은 키를 단순 삭제하는 대신 로그아웃 상태를 저장하고 과거 세션 값을 제거한다.
다른 탭의 storage 이벤트는 rehydrate를 호출해 메모리 상태를 맞춘다.
HMR dispose에서는 등록한 이벤트 리스너를 제거한다.

저장소 접근 예외는 내부에서 처리하므로 저장소가 차단된 경우에도 메모리 상태로 동작한다.
이때 브라우저 재시작 후 상태 유지까지 보장되는 것은 아니다.

수동 확인 항목: 새로고침 후 복원, 두 탭 사이 로그아웃 반영, 잘못된 저장 값 처리.
실제 토큰 값은 문서나 테스트 결과에 붙여 넣지 않는다.
