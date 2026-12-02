# 계산 중 이동 구간 반영

구현: [use-pending-transport-watch.ts](../../src/features/trip/hooks/use-pending-transport-watch.ts),
[plan-transport.ts](../../src/features/trip/lib/plan-transport.ts).

비어 있는 이동 구간은 전체 일정 버전 감시와 별도로 조회한다.
경로 계산 완료만으로 날짜 일정 버전이 올라가지 않는다는 전제에 따른 처리다.
조회 대상은 findPendingTransportLegs 결과를 TRANSPORT_WATCH_LIMIT만큼 제한한다.

쿼리 키에는 날짜 일정 버전을 포함한다.
응답의 previousTransport와 nextTransport를 applyTransportToPlans에 전달해
tripKeys.plans 캐시를 갱신한다. null인 이동 구간은 건너뛴다.
반영 시 버전과 연결 관계를 확인하는 세부 로직은 plan-transport.ts에 있다.

대기 시간은 대상 구간 집합과 재시도 횟수로 구분한다.
편집 등으로 enabled만 꺼지는 동안에도 대기 시간은 계속 흐른다.
시간이 끝나면 조회를 멈추고 isTimedOut을 반환한다.
retry는 timeout 상태를 비우고 재시도 횟수를 증가시킨다.

수동 확인 항목: 경로 지연 응답, 대기 중 일정 수정, timeout 후 재시도.
이 항목은 구현 검토용 시나리오이며 실제 API 테스트 기록은 아니다.
