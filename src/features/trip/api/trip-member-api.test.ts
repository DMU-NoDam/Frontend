import { beforeEach, describe, expect, it, vi } from 'vitest'

const client = vi.hoisted(() => ({
  get: vi.fn(),
  post: vi.fn(),
}))

vi.mock('@/shared/api/client', () => ({ apiClient: client }))

const { tripMemberApi } = await import('./trip-member-api')

beforeEach(() => {
  Object.values(client).forEach((fn) => fn.mockReset())
})

describe('getMembers', () => {
  it('멤버 목록 body 를 그대로', async () => {
    const members = [{ userId: 1, name: '아루비', owner: true }]
    client.get.mockResolvedValue({ data: { body: members } })

    expect(await tripMemberApi.getMembers('7')).toBe(members)
    expect(client.get).toHaveBeenCalledWith('/trip/api/7/members')
  })
})

describe('leaveTrip', () => {
  it('새 방장을 고르면 body 에 담는다', async () => {
    client.post.mockResolvedValue({})

    await tripMemberApi.leaveTrip('7', 3)

    expect(client.post).toHaveBeenCalledWith('/trip/api/7/leave', { newOwnerUserId: 3 })
  })

  it('새 방장이 없으면 body 없이', async () => {
    client.post.mockResolvedValue({})

    await tripMemberApi.leaveTrip('7')

    expect(client.post).toHaveBeenCalledWith('/trip/api/7/leave', undefined)
  })
})

describe('초대 링크', () => {
  it('링크 토큰만 꺼낸다', async () => {
    client.post.mockResolvedValue({ data: { body: { token: 'invite-abc' } } })

    expect(await tripMemberApi.getOrCreateInvitationLink('7')).toBe('invite-abc')
    expect(client.post).toHaveBeenCalledWith('/trip/api/7/invitations/link')
  })

  it('미리보기는 로그인 없이 public 경로', async () => {
    const preview = { tripName: '도쿄 여행' }
    client.get.mockResolvedValue({ data: { body: preview } })

    expect(await tripMemberApi.previewInvitation('invite-abc')).toBe(preview)
    expect(client.get).toHaveBeenCalledWith('/trip/public/invitations/invite-abc')
  })

  it('참여는 api 경로로 POST', async () => {
    client.post.mockResolvedValue({})

    await tripMemberApi.joinInvitation('invite-abc')

    expect(client.post).toHaveBeenCalledWith('/trip/api/invitations/invite-abc/join')
  })
})
