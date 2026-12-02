# API 요청과 토큰 갱신

구현: [client.ts](../../src/shared/api/client.ts).

apiClient와 refreshClient는 VITE_API_BASE_URL을 사용하며 기본 timeout은 5초다.
환경 변수가 비어 있으면 baseURL은 빈 문자열이다.
apiClient의 요청 인터셉터는 저장된 accessToken이 있을 때 Bearer 헤더를 붙인다.

응답 인터셉터는 401에서 토큰 재발급을 시도한다. 403은 재발급 대상이 아니다.
dev-token 모드이거나 test 모드가 아닌데 refreshToken이 없으면 로그아웃한다.

동시에 발생한 401은 갱신 중 대기열에 들어간다. 갱신 성공 시 새 토큰으로
대기 요청을 재개하며, 실패하면 대기 요청을 거절하고 로그아웃한다.
갱신을 시작한 요청에는 _retry 표시를 남긴다.

갱신 방식은 test 모드, VITE_USE_MOCK_AUTH, 일반 API 순으로 분기한다.
일반 API 경로는 /user/public/token-refresh이며 refreshClient를 사용한다.
이 인스턴스에는 apiClient의 인터셉터가 설치되어 있지 않다.

수동 확인 항목: 만료 토큰의 401, 권한 오류의 403, 동시 요청 중 갱신 실패.
백엔드 응답까지 검증한 기록이 아니라 현재 클라이언트 구현을 설명한 문서다.
