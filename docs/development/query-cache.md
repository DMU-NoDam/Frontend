# 서버 상태 캐시 구성

기본값: [query-client.ts](../../src/query/query-client.ts).
쿼리는 retry 1, staleTime 30초, refetchOnWindowFocus false이며 mutation은 retry 0이다.
개별 훅의 옵션은 이 기본값을 덮어쓸 수 있다.

| 키 정의 | 주요 구분 |
| --- | --- |
| [tripKeys](../../src/features/trip/query/trip-keys.ts) | 목록, 상세, 일정, 버전 조회, 이동 구간, 멤버, 초대 |
| [toolKeys](../../src/features/tool/query/tool-keys.ts) | 여행별 메모, 도시·날짜별 날씨, 통화쌍별 환율 |

tripKeys의 루트는 trips이고 toolKeys의 루트는 tools다.
일정 키에는 tripId가 들어가며 이동 구간 키에는 날짜 일정 ID, 버전, 장소 ID도 들어간다.
버전 확인 키에는 대상 날짜 ID 집합이 들어가지만 비교할 버전 자체는 포함되지 않는다.

메모 변경 성공 후에는 해당 여행의 메모 키를 무효화한다.
초대 참여 성공 후에는 tripKeys.all을 무효화한다.

캐시 관련 수정 시에는 키의 대상 범위와 무효화 범위를 함께 확인한다.
특히 여행 전환 시 다른 여행의 데이터가 재사용되지 않는지 확인한다.
이 항목들은 후속 작업의 확인 기준이며 자동 테스트 결과가 아니다.
