# 일정 파생 데이터와 이동 경로 캐시

## 테마 카드 집계

[plan-mapper.ts](../../src/features/trip/api/plan-mapper.ts)는 날짜 일정을 날짜순으로
모은 뒤 FOOD, HEALING, LANDMARK, ACTIVITY 순서로 카드를 만든다.
장소가 없는 테마는 카드에서 제외한다. 장소 순서는 매퍼에서 다시 정렬하지 않는다.

카드 통계는 장소 목록을 한 번 순회해 계산한다.

| 값 | 계산 기준 |
| --- | --- |
| 일수 | 장소의 date 중 서로 다른 값의 개수 |
| 숙박 수 | 일수 - 1, 최소 0 |
| 일정 수 | 장소 개수 |
| 이동 시간 | fromTransport.takeTime의 초 합계를 60으로 나눈 뒤 반올림 |
| 이동 거리 | fromTransport.totalDistanceMeters 합계 |

이동 구간이 없는 장소도 일수와 일정 수에 포함된다.
시간은 구간별로 먼저 반올림하지 않는다. 예를 들어 20초씩 두 구간이면
합계 40초를 기준으로 1분이 된다.

## 늦게 도착한 이동 응답

[plan-transport.ts](../../src/features/trip/lib/plan-transport.ts)의 대기 구간 탐색은
orderIndex를 기준으로 인접 장소를 찾고, 마지막 장소는 제외한다.
이동 응답 반영 시에는 요청한 날짜 일정의 버전, 현재 장소 연결 관계,
해당 fromTransport가 아직 비어 있는지를 확인한다.
조건이 맞지 않으면 원래 캐시 객체를 그대로 반환한다.

경로 상세 조회는 transport ID가 같고 routeInfo가 null인 구간에만 경로를 채운다.
해당 장소와 날짜 일정만 새 객체로 만들고 다른 날짜·장소 객체는 유지한다.
변경할 구간이 없으면 최상위 캐시 객체도 유지한다.

## 검증

```sh
node --test tests/plan-theme-cards.test.mjs tests/plan-transport.test.mjs
```

[테마 카드 테스트](../../tests/plan-theme-cards.test.mjs)는 테마 순서, 빈 테마,
시간 반올림과 일수 집계를 확인한다.
[이동 캐시 테스트](../../tests/plan-transport.test.mjs)는 늦은 응답 거절,
원본 보존과 변경 없는 객체 참조 유지를 확인한다.
실제 서버의 경로 생성이나 브라우저 지도 표시는 이 테스트 범위에 포함되지 않는다.
