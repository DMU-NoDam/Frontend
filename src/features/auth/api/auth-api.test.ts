import { beforeEach, describe, expect, it, vi } from 'vitest'

const client = vi.hoisted(() => ({ get: vi.fn() }))
const refresh = vi.hoisted(() => ({ post: vi.fn() }))

vi.mock('@/shared/api/client', () => ({ apiClient: client, refreshClient: refresh }))

// 로컬 .env 의 mock 설정과 상관없이 실제 API 경로를 테스트한다
vi.stubEnv('VITE_USE_MOCK_AUTH', 'false')
vi.stubEnv('VITE_API_BASE_URL', 'https://api.arubi.dev')
const { authApi } = await import('./auth-api')

beforeEach(() => {
  client.get.mockReset()
  refresh.post.mockReset()
})

describe('getOAuthStartUrl', () => {
  it.each(['google', 'kakao', 'naver'] as const)('%s 로그인 시작 주소', (provider) => {
    expect(authApi.getOAuthStartUrl(provider)).toBe(
      `https://api.arubi.dev/user/public/oauth?provider=${provider}`,
    )
  })
})

describe('login', () => {
  it('인가 코드를 query 로 보내고 세션 body 를 돌려준다', async () => {
    const session = {
      accessToken: 'access',
      refreshToken: 'refresh',
      user: { email: 'a@arubi.dev', name: '아루비', provider: 'kakao', oauthUser: true },
    }
    client.get.mockResolvedValue({ data: { message: 'ok', body: session } })

    expect(await authApi.login({ provider: 'kakao', code: 'auth-code' })).toBe(session)
    expect(client.get).toHaveBeenCalledWith('/user/public/oauth/kakao', {
      params: { code: 'auth-code' },
    })
  })
})

describe('tokenRefresh', () => {
  it('인터셉터 없는 refreshClient 로 token 필드에 담아 보낸다', async () => {
    const tokens = { accessToken: 'new-access', refreshToken: 'new-refresh' }
    refresh.post.mockResolvedValue({ data: { body: tokens } })

    expect(await authApi.tokenRefresh('old-refresh')).toBe(tokens)
    expect(refresh.post).toHaveBeenCalledWith('/user/public/token-refresh', {
      token: 'old-refresh',
    })
  })
})
