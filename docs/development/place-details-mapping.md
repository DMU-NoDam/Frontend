# Google 장소 상세의 화면 데이터 변환

구현: [place-details-mapper.ts](../../src/features/trip/lib/place-details-mapper.ts)

SDK 조회와 화면 데이터 변환의 책임을 나눴다.
usePlaceDetails는 지도 라이브러리 준비, Place 생성, fetchFields, 캐시 옵션을 담당한다.
mapPlaceDetails는 SDK 객체를 화면에 필요한 필드로 변환한다.

## 필드 대응

| SDK 필드 | 화면 데이터 |
| --- | --- |
| displayName | name |
| formattedAddress | address |
| rating | rating |
| userRatingCount | ratingCount |
| regularOpeningHours.weekdayDescriptions | hours |
| photos의 getURI 결과 | photos의 url |
| photos의 authorAttributions | photos의 authors |

스칼라의 undefined, null, 빈 문자열, 숫자 0은 각각 보존한다.
영업시간·사진·리뷰·출처 목록이 없으면 빈 배열을 제공한다.
없는 목록의 기본 배열은 매 호출 새로 생성된다.

## 사진과 출처

사진은 앞에서 최대 6개를 사용한다. URI는 maxWidth 800, maxHeight 600으로 요청한다.
SDK의 getURI를 해당 사진 객체의 메서드로 호출해 this 문맥을 유지한다.
7번째 이후 사진의 URI는 요청하지 않는다.
사진의 저작자 정보, 리뷰의 작성자 정보, 제공자 출처는 삭제하거나 재정렬하지 않는다.

URI 생성에서 발생한 오류는 그대로 전달해 query의 오류 처리가 담당하게 한다.
원본 SDK 객체를 수정하거나 누락된 평점을 임의로 채우지 않는다.

## 검증 범위

place-details-mapper.test.ts는 누락 필드, 평점 0, 사진 제한, 메서드 문맥,
URI 실패 전파와 출처 보존을 검사한다.
실제 Google API 키나 네트워크가 필요하지 않으며 SDK 연동 검증은 별도다.

검사 명령: `npm test` 및 `npm run verify`.
