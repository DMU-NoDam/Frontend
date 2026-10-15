# 날씨 날짜 선택과 헤더 표시

구현: [weather-presentation.ts](../../src/features/tool/lib/weather-presentation.ts)

useDayWeather와 WeatherHeader가 사용하는 순수 데이터 처리와 날짜 표기를 분리했다.
API 호출과 React Query 옵션은 기존 훅에 남아 있다.

## 하루 예보 선택

forecast 배열에서 요청한 날짜와 정확히 일치하는 첫 항목을 선택한다.
일치하는 항목이 없으면 배열의 첫 항목을 사용한다.
가장 가까운 날짜를 계산하거나 날짜순으로 다시 정렬하지 않는다.
동일한 날짜가 중복되면 첫 일치 항목이 우선한다.

응답이 아직 없거나 예보 배열이 비어 있으면 day는 undefined다.
FORECAST와 CLIMATE 항목 모두 같은 선택 규칙을 사용한다.

## 현재 날씨

current는 하루 예보와 별도로 반환한다.
current가 null 또는 undefined이면 반환값은 undefined다.
최고기온을 현재 기온 대신 사용하지 않는다.
따라서 하루 예보가 비어 있어도 current 자체는 보존할 수 있다.

헤더가 로딩·오류·예보 없음 중 어떤 상태를 보여줄지는 컴포넌트에서 판단한다.
날씨 코드 0과 기온 0은 모두 유효한 값이다.

## 날짜 라벨

YYYY-MM-DD를 연·월·일 숫자로 나눠 로컬 Date를 만든다.
한국어 월·일·요일로 표시하며 날짜 문자열을 직접 UTC로 파싱하지 않는다.
입력 유효성 검사나 날짜 보정 기능을 새로 추가한 것은 아니다.

## 검증 범위

weather-presentation.test.ts는 요청 날짜, 누락 날짜, 중복 날짜,
빈 예보와 현재 날씨의 조합, 윤년과 연말 라벨을 확인한다.
화면에서는 현재 기온이 없을 때 큰 숫자가 나타나지 않는지 별도로 확인한다.

검사 명령: `npm test` 및 `npm run verify`.
