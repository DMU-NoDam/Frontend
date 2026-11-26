# 여행 도구의 데이터 관리

구현: [use-checklist.ts](../../src/features/tool/hooks/use-checklist.ts),
[use-memos.ts](../../src/features/tool/hooks/use-memos.ts).

체크리스트는 useChecklistStore의 itemsByTrip에서 여행별 항목을 가져온다.
저장 항목이 없으면 createDefaultChecklist를 사용한다.
훅은 items, addItem, toggleItem, removeItem을 반환하고 각 동작에 tripId를 전달한다.
현재 훅은 체크리스트 서버 API를 호출하지 않는다.

메모는 memoApi와 React Query를 사용한다.
조회와 생성에는 tripId가 전달되며 수정과 삭제에는 memoId가 전달된다.
생성·수정·삭제 성공 후에는 해당 tripId의 toolKeys.memos를 무효화한다.

| 확인 대상 | 확인할 동작 |
| --- | --- |
| 체크리스트 | 여행 전환 시 여행별 항목 분리 |
| 기본 체크리스트 | 저장값이 없는 여행의 초기 항목 |
| 메모 생성 | 성공 후 목록 갱신 |
| 메모 수정·삭제 | 대상 메모와 해당 여행 목록 갱신 |

표는 후속 수동 검증 항목이다. 이 문서 추가 과정에서 서버 쓰기 작업은 수행하지 않았다.
