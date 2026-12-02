# 라우팅과 접근 제어

라우트는 [AppRouter.tsx](../../src/app/router/AppRouter.tsx)에 정의되어 있다.
모든 경로는 RootLayout 아래에 있으며, 루트 경로는 /dashboard로 이동한다.

| 구분 | 경로 |
| --- | --- |
| 보호 라우트 밖 | /dashboard, /login, /oauth/callback, /oauth/callback/:provider |
| 보호 라우트 밖 | /trips/create, /invitations/:token |
| 보호 라우트 안 | /trips, /trips/:tripId/select, /trips/:tripId/detail |
| 보호 라우트 안 | /tools, /mypage, /mypage/service |

[ProtectedRoute](../../src/app/router/protected-route.tsx)는 인증 저장소 복원이 끝나기 전에는
아무것도 렌더링하지 않는다. 복원 후 미인증이면 /login으로 replace 이동하고,
인증 상태이면 Outlet을 렌더링한다.

라우트 보호 밖이라는 분류는 페이지 내부의 인증 처리나 서버 권한 검사가 없다는 뜻은 아니다.

수동 확인 항목: 미인증 상태로 /trips에 직접 접근한 경우와, 로그인 상태에서
같은 주소를 새로고침한 경우를 비교한다. 이 문서는 확인 절차이며 테스트 통과 기록은 아니다.
