# 지도 스크립트 로딩

구현: [google-maps-loader.ts](../../src/shared/lib/google-maps-loader.ts).

loadGoogleMapsScript는 VITE_GOOGLE_MAPS_API_KEY가 없으면 실패한다.
이미 window.google.maps.importLibrary가 존재하면 즉시 완료한다.
로딩 중에는 scriptPromise를 공유해 중복 호출이 같은 작업을 기다리게 한다.

스크립트 URL은 Google Maps JavaScript API이며 places 라이브러리와 async 로딩을 요청한다.
script.onerror에서는 scriptPromise를 비워 후속 호출이 다시 시도할 수 있게 한다.
script.onload는 로드 상태를 기록하고 Promise를 완료한다.

waitForGoogleMaps는 스크립트 로딩 이후 importLibrary가 준비되었는지 확인한다.
즉시 준비되지 않으면 100ms 간격으로 확인하며 기본 제한 시간은 10초다.
이 제한 시간은 스크립트 다운로드를 포함하는 전체 제한 시간이 아니라,
loadGoogleMapsScript 완료 후 준비 여부를 확인하는 구간에 적용된다.

수동 확인 항목: 키 누락, 스크립트 로딩 실패, 여러 컴포넌트의 동시 지도 요청.
이 문서는 저장소의 로더 구현을 설명하며 외부 API 설정을 검증한 결과는 아니다.
