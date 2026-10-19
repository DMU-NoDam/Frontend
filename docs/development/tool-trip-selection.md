# 여행 도구의 선택과 URL 상태

구현: [tool-selection.ts](../../src/features/tool/lib/tool-selection.ts)

TripToolPage에서 여행 선택, 검색 매개변수 갱신, 로컬 오늘 날짜를 분리했다.
여행 API와 화면의 렌더링 구조는 그대로 유지한다.

## 선택 우선순위

호출부는 getUpcomingFixedTrips로 아직 끝나지 않은 확정 여행 목록을 만든다.
selectToolTrip은 이 목록을 받아 다음 순서로 선택한다.

1. trip 매개변수와 ID가 같은 여행
2. 현재 진행 중인 첫 여행
3. 목록의 첫 여행

선택한 ID가 삭제되었거나 목록에 없으면 진행 중 여행으로 돌아간다.
진행 중 여행이 여러 개면 입력 순서의 첫 일치 항목을 사용한다.
이 함수가 목록을 정렬하거나 확정 여부를 다시 필터링하지 않는다.
빈 목록이면 undefined를 반환한다.

## 검색 매개변수 보존

updateToolSearchParam은 URLSearchParams를 복사한 뒤 지정된 키만 수정한다.
null은 키 삭제이고 빈 문자열은 값이 빈 매개변수다.
다른 키의 중복 값과 순서는 유지한다.
변경 대상 키에 중복 값이 있으면 set 또는 delete의 기본 동작을 따른다.
React Router의 replace 옵션은 기존 페이지 코드에 남겨 둔다.

## 날씨 조회 날짜

getLocalToday는 브라우저 로컬 연·월·일로 YYYY-MM-DD를 만든다.
UTC 기준의 toISOString 날짜를 사용하지 않는다.
여행 출발일이 멀더라도 날씨 조회에는 오늘 날짜를 사용하는 기존 정책이다.

## 검증 범위

tool-selection.test.ts는 선택 ID 우선순위, 사라진 ID, 진행 중 여행,
빈 목록, 다른 URL 값 보존과 새벽·연말·윤년의 날짜를 확인한다.
주소 변경 후 뒤로 가기 동작과 여행별 카드 교체는 브라우저 확인 대상이다.

검사 명령: `npm test` 및 `npm run verify`.
