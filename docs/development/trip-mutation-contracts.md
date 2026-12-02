# 여행 변경과 요청 변환의 검증 기준

## 여행 요약 캐시 갱신

[invalidate-trip-summary.ts](../../src/features/trip/query/invalidate-trip-summary.ts)는
기본 정보 수정과 확정 여부 수정에 공통으로 사용된다.
여행 목록과 해당 여행의 상세 키를 무효화하며, 다른 여행 상세·일정·멤버·메모는
이 함수에서 무효화하지 않는다. 목록 키 아래의 하위 쿼리도 기존처럼 포함한다.

함수는 void를 반환한다. 기존 성공 콜백과 같이 재조회를 기다리지 않고
mutation 성공 처리를 마친다. 삭제·탈퇴·테마 확정은 갱신 대상이 다르므로
각 훅의 기존 처리를 유지한다.

## 생성 요청 변환

[trip-mapper.ts](../../src/features/trip/api/trip-mapper.ts)의 기존 요청 규칙을
회귀 테스트로 고정한다. 이 문서 작업에서 해당 매퍼의 동작은 변경하지 않았다.

| 입력 | 요청 값 |
| --- | --- |
| scheduleType 또는 priceType 누락 | NORMAL |
| selectedPlace | 장소 id 배열 |
| hotel | 첫 숙소 id, 숙소가 없으면 필드 생략 |
| departFlight | 목적지 도착 공항과 도착 시각 |
| arriveFlight | 목적지 출발 공항과 출발 시각 |

도시가 여러 개이면 처음 두 이름으로 여행명을 만든다.
알려지지 않은 도시 ID는 그대로 이름에 사용한다.
항공편이 없으면 해당 값은 undefined이며 JSON 직렬화 시 생략된다.
요약 응답의 숫자 id는 문자열로 바꾸고, 과거 응답에서 regionCodes가 없으면
빈 배열로 맞춘다.

## 편집 대상과 삽입 위치

[plan-target.ts](../../src/features/trip/lib/plan-target.ts)는 캐시에 있는 날짜 일정의
ID와 버전을 사용한다. 버전 0도 유효하며 대상이 없으면 null을 반환한다.
장소 다음에 삽입할 때는 startTime 대신 orderIndex로 이웃을 찾는다.
마지막 장소 뒤는 nextPlacePlanId가 null이다. 대상 날짜나 장소가 없으면
삽입 위치를 만들지 않는다.

## 검증

```sh
node --test tests/trip-query-invalidation.test.mjs tests/trip-request-mapper.test.mjs tests/plan-edit-target.test.mjs
```

캐시 테스트는 실제 QueryClient에 로컬 데이터를 넣어 무효화 범위를 확인한다.
API 요청은 보내지 않는다. 매퍼와 편집 대상 테스트도 로컬 입력만 사용하므로
서버의 인증·권한·쓰기 성공 여부는 별도 연동 검증 대상이다.
