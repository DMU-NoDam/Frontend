import { beforeEach, describe, expect, it, vi } from 'vitest'

const client = vi.hoisted(() => ({ patch: vi.fn(), delete: vi.fn() }))

vi.mock('@/shared/api/client', () => ({ apiClient: client }))

const { userApi } = await import('./user-api')

beforeEach(() => {
  client.patch.mockReset()
  client.delete.mockReset()
})

describe('userApi', () => {
  it('이름 변경은 name 하나만 PATCH', async () => {
    client.patch.mockResolvedValue({})

    await userApi.updateName('새 이름')

    expect(client.patch).toHaveBeenCalledWith('/user/api', { name: '새 이름' })
  })

  it('회원 탈퇴는 DELETE', async () => {
    client.delete.mockResolvedValue({})

    await userApi.deleteAccount()

    expect(client.delete).toHaveBeenCalledWith('/user/api')
  })

  it('요청이 실패하면 에러를 그대로 던진다', async () => {
    client.delete.mockRejectedValue(new Error('500'))

    await expect(userApi.deleteAccount()).rejects.toThrow('500')
  })
})
