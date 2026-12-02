# 초대 미리보기와 참여

구현: [use-invitation-preview.ts](../../src/features/trip/hooks/use-invitation-preview.ts),
[use-join-invitation.ts](../../src/features/trip/hooks/use-join-invitation.ts).

초대 화면의 라우트는 /invitations/:token이다.
라우터의 ProtectedRoute 바깥에 등록되어 있으며 페이지 내부 처리와는 구분해야 한다.

미리보기 훅은 token이 있을 때만 실행한다.
캐시 키는 tripKeys.invitationPreview(token)이고 실패 시 자동 재시도하지 않는다.
조회는 tripMemberApi.previewInvitation에 위임한다.

참여 훅은 전달받은 token으로 tripMemberApi.joinInvitation을 호출한다.
참여 성공 시 token만으로 여행 ID를 알 수 없으므로 tripKeys.all을 무효화한다.
이 훅 자체에는 성공 후 화면 이동 로직이 없으므로 화면 동작은 호출부에서 확인한다.

수동 확인 항목: 토큰 없는 미리보기 비활성화, 유효하지 않은 초대의 실패 표시,
참여 성공 후 여행 목록 갱신.
이는 코드에서 도출한 확인 항목이며 실제 초대를 생성하거나 참여한 기록은 아니다.
