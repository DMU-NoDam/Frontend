# 장소 상세의 외부 링크

구현: [place-links.ts](../../src/features/trip/lib/place-links.ts)

장소 사진·작성자·제공자 링크는 safeWebURL을 통해 처리한다.
Google Maps의 전체 정보 링크는 buildPlaceMapsURL에서 만든다.

## 웹 주소 제한

safeWebURL은 URL 파싱에 성공하고 프로토콜이 http: 또는 https:인 경우에만
정규화한 href를 반환한다. 상대 경로, 프로토콜 없는 주소, javascript:, data:,
file:, mailto: 등은 undefined를 반환한다.
호스트 허용 목록 검사나 HTML 정화 함수는 아니다.

작성자 URL이 없거나 허용되지 않으면 컴포넌트는 이름을 일반 텍스트로 표시한다.
이미지 주소도 같은 함수를 거친다. 이 정책을 이번 분리 과정에서 바꾸지 않았다.

## 지도 검색 매개변수

기본 주소는 https://www.google.com/maps/search/이며 api=1을 사용한다.
query에는 장소 이름, 공백, 주소를 순서대로 조합한다.
googleId의 앞뒤 공백을 제거한 값이 있으면 query_place_id에 넣는다.
빈 ID는 매개변수 자체를 생략한다.

URLSearchParams를 사용하므로 이름이나 주소에 들어 있는 &, #, + 등의 문자가
별도의 매개변수나 fragment로 해석되지 않는다.
컴포넌트의 target 및 rel 속성은 기존 값을 유지한다.

## 검증 범위

place-links.test.ts는 프로토콜 제한, 호스트 정규화, 한국어 경로,
공백 ID와 특수문자 검색어를 검사한다.
실제 외부 웹사이트에 접속하거나 응답을 검증하는 테스트는 아니다.

검사 명령: `npm test` 및 `npm run verify`.
