# 여행 생성 상태와 재시도

구현: [trip-creation-store.ts](../../src/app/store/trip-creation-store.ts),
[use-create-trip.ts](../../src/features/trip/hooks/use-create-trip.ts).

생성 상태는 arubi-trip-creation 키로 sessionStorage에 저장한다.
tripId, startedAt, attempt, status, isError를 관리하며 status는
pending, done, failed, timeout 중 하나다.

start는 여행 ID와 시작 시간을 기록하고 attempt를 0으로 초기화한다.
retry는 여행 ID가 있을 때 같은 여행의 attempt를 증가시키고 시작 시간을 갱신한다.
여행 ID가 없으면 retry는 상태를 바꾸지 않는다.
clear는 여행 ID와 시작 시간을 비우고 초기 상태로 돌아간다.

이 store는 페이지 이동이나 새로고침 뒤 생성 watcher가 작업을 재개할 때 쓰는 상태다.
상태 저장 자체가 서버 파이프라인의 다음 단계를 실행하는 것은 아니다.

생성 mutation에서 Axios 오류 응답의 code가 0002이면 생성 상태와
trip_form_pending을 지운 뒤 /trips/create로 replace 이동한다.
이동 state에는 restartTripCreation: true를 전달한다.

수동 확인 항목: 생성 중 새로고침, 같은 여행 재시도, 0002 응답 후 입력 화면 복귀.
서버에서의 생성 성공 여부는 별도 연동 검증이 필요하다.
