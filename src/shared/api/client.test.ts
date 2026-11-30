import { AxiosError, AxiosHeaders } from 'axios'
import type { AxiosResponse, InternalAxiosRequestConfig } from 'axios'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { AuthMode } from '@/features/auth/types/auth-types'

type FakeAuthState = {
  accessToken: string | null
  refreshToken: string | null
  authMode: AuthMode | null
  setTokens: ReturnType<typeof vi.fn>
  logout: ReturnType<typeof vi.fn>
}

const auth = vi.hoisted(() => ({ state: {} as FakeAuthState }))
const testRefresh = vi.hoisted(() => vi.fn())

vi.mock('@/app/store/auth-store', () => ({
  useAuthStore: { getState: () => auth.state },
}))
vi.mock('@/features/auth/api/test-auth-api', () => ({
  testAuthApi: { refresh: testRefresh },
}))

const ok = (config: InternalAxiosRequestConfig, data: unknown = {}): AxiosResponse => ({
  data,
  status: 200,
  statusText: 'OK',
  headers: {},
  config,
})

const fail = (config: InternalAxiosRequestConfig, status: number) =>
  new AxiosError(`status ${status}`, String(status), config, null, {
    data: {},
    status,
    statusText: '',
    headers: {},
    config,
  })

const authorization = (config: InternalAxiosRequestConfig) =>
  AxiosHeaders.from(config.headers).get('Authorization')

// client 는 재발급 진행 여부를 모듈 변수로 들고 있으므로 테스트마다 다시 불러온다.
const loadClient = async () => {
  vi.resetModules()
  return import('./client')
}

beforeEach(() => {
  auth.state = {
    accessToken: 'old-access',
    refreshToken: 'old-refresh',
    authMode: 'oauth',
    setTokens: vi.fn((tokens: { accessToken: string }) => {
      auth.state.accessToken = tokens.accessToken
    }),
    logout: vi.fn(),
  }
  testRefresh.mockReset()
})

describe('요청 인터셉터', () => {
  it('액세스 토큰을 Bearer 로 붙인다', async () => {
    const { apiClient } = await loadClient()
    const adapter = vi.fn(async (config: InternalAxiosRequestConfig) => ok(config))
    apiClient.defaults.adapter = adapter

    await apiClient.get('/trip/api')

    expect(authorization(adapter.mock.calls[0][0])).toBe('Bearer old-access')
  })

  it('토큰이 없으면 Authorization 을 붙이지 않는다', async () => {
    auth.state.accessToken = null
    const { apiClient } = await loadClient()
    const adapter = vi.fn(async (config: InternalAxiosRequestConfig) => ok(config))
    apiClient.defaults.adapter = adapter

    await apiClient.get('/trip/api')

    expect(authorization(adapter.mock.calls[0][0])).toBeUndefined()
  })
})

describe('응답 인터셉터: 401 재발급', () => {
  it('401 이면 토큰을 재발급하고 새 토큰으로 다시 요청한다', async () => {
    const { apiClient, refreshClient } = await loadClient()
    const adapter = vi.fn(async (config: InternalAxiosRequestConfig) =>
      authorization(config) === 'Bearer old-access'
        ? Promise.reject(fail(config, 401))
        : ok(config, { body: 'retried' }),
    )
    apiClient.defaults.adapter = adapter
    const refreshAdapter = vi.fn(async (config: InternalAxiosRequestConfig) =>
      ok(config, { body: { accessToken: 'new-access', refreshToken: 'new-refresh' } }),
    )
    refreshClient.defaults.adapter = refreshAdapter

    const { data } = await apiClient.get('/trip/api')

    expect(data).toEqual({ body: 'retried' })
    expect(refreshAdapter).toHaveBeenCalledOnce()
    expect(JSON.parse(refreshAdapter.mock.calls[0][0].data)).toEqual({ token: 'old-refresh' })
    expect(auth.state.setTokens).toHaveBeenCalledWith({
      accessToken: 'new-access',
      refreshToken: 'new-refresh',
    })
    expect(authorization(adapter.mock.calls[1][0])).toBe('Bearer new-access')
  })

  it('403 은 재발급하지 않는다', async () => {
    const { apiClient, refreshClient } = await loadClient()
    apiClient.defaults.adapter = async (config) => Promise.reject(fail(config, 403))
    const refreshAdapter = vi.fn()
    refreshClient.defaults.adapter = refreshAdapter

    await expect(apiClient.get('/trip/api')).rejects.toMatchObject({
      response: { status: 403 },
    })
    expect(refreshAdapter).not.toHaveBeenCalled()
    expect(auth.state.logout).not.toHaveBeenCalled()
  })

  it('재시도한 요청이 또 401 이면 다시 재발급하지 않는다', async () => {
    const { apiClient, refreshClient } = await loadClient()
    apiClient.defaults.adapter = async (config) => Promise.reject(fail(config, 401))
    const refreshAdapter = vi.fn(async (config: InternalAxiosRequestConfig) =>
      ok(config, { body: { accessToken: 'new-access', refreshToken: 'new-refresh' } }),
    )
    refreshClient.defaults.adapter = refreshAdapter

    await expect(apiClient.get('/trip/api')).rejects.toMatchObject({
      response: { status: 401 },
    })
    expect(refreshAdapter).toHaveBeenCalledOnce()
  })

  it('refreshToken 이 없으면 로그아웃한다', async () => {
    auth.state.refreshToken = null
    const { apiClient, refreshClient } = await loadClient()
    apiClient.defaults.adapter = async (config) => Promise.reject(fail(config, 401))
    const refreshAdapter = vi.fn()
    refreshClient.defaults.adapter = refreshAdapter

    await expect(apiClient.get('/trip/api')).rejects.toBeInstanceOf(AxiosError)
    expect(auth.state.logout).toHaveBeenCalledOnce()
    expect(refreshAdapter).not.toHaveBeenCalled()
  })

  it('dev-token 모드는 재발급 없이 로그아웃한다', async () => {
    auth.state.authMode = 'dev-token'
    const { apiClient, refreshClient } = await loadClient()
    apiClient.defaults.adapter = async (config) => Promise.reject(fail(config, 401))
    const refreshAdapter = vi.fn()
    refreshClient.defaults.adapter = refreshAdapter

    await expect(apiClient.get('/trip/api')).rejects.toBeInstanceOf(AxiosError)
    expect(auth.state.logout).toHaveBeenCalledOnce()
    expect(refreshAdapter).not.toHaveBeenCalled()
  })

  it('test 모드는 테스트 계정 API 로 재발급한다', async () => {
    auth.state.authMode = 'test'
    auth.state.refreshToken = null
    testRefresh.mockResolvedValue({ accessToken: 'test-access', refreshToken: 'test-refresh' })
    const { apiClient, refreshClient } = await loadClient()
    const adapter = vi.fn(async (config: InternalAxiosRequestConfig) =>
      authorization(config) === 'Bearer old-access'
        ? Promise.reject(fail(config, 401))
        : ok(config),
    )
    apiClient.defaults.adapter = adapter
    const refreshAdapter = vi.fn()
    refreshClient.defaults.adapter = refreshAdapter

    await apiClient.get('/trip/api')

    expect(testRefresh).toHaveBeenCalledOnce()
    expect(refreshAdapter).not.toHaveBeenCalled()
    expect(authorization(adapter.mock.calls[1][0])).toBe('Bearer test-access')
  })

  it('재발급이 실패하면 로그아웃하고 재발급 에러를 던진다', async () => {
    const { apiClient, refreshClient } = await loadClient()
    apiClient.defaults.adapter = async (config) => Promise.reject(fail(config, 401))
    refreshClient.defaults.adapter = async (config) => Promise.reject(fail(config, 400))

    await expect(apiClient.get('/trip/api')).rejects.toMatchObject({
      response: { status: 400 },
    })
    expect(auth.state.logout).toHaveBeenCalledOnce()
  })

  it('동시에 401 이 나도 재발급은 한 번만 하고 모두 다시 요청한다', async () => {
    const { apiClient, refreshClient } = await loadClient()
    const adapter = vi.fn(async (config: InternalAxiosRequestConfig) =>
      authorization(config) === 'Bearer old-access'
        ? Promise.reject(fail(config, 401))
        : ok(config, { url: config.url }),
    )
    apiClient.defaults.adapter = adapter
    let finishRefresh!: () => void
    const refreshAdapter = vi.fn(
      (config: InternalAxiosRequestConfig) =>
        new Promise<AxiosResponse>((resolve) => {
          finishRefresh = () =>
            resolve(ok(config, { body: { accessToken: 'new-access', refreshToken: 'new-refresh' } }))
        }),
    )
    refreshClient.defaults.adapter = refreshAdapter

    const first = apiClient.get('/a')
    await vi.waitFor(() => expect(refreshAdapter).toHaveBeenCalled())
    const second = apiClient.get('/b')
    await vi.waitFor(() => expect(adapter).toHaveBeenCalledTimes(2))
    finishRefresh()

    const results = await Promise.all([first, second])

    expect(results.map((r) => r.data.url)).toEqual(['/a', '/b'])
    expect(refreshAdapter).toHaveBeenCalledOnce()
  })

  it('재발급이 실패하면 기다리던 요청도 실패한다', async () => {
    const { apiClient, refreshClient } = await loadClient()
    const adapter = vi.fn(async (config: InternalAxiosRequestConfig) =>
      Promise.reject(fail(config, 401)),
    )
    apiClient.defaults.adapter = adapter
    let failRefresh!: () => void
    refreshClient.defaults.adapter = (config) =>
      new Promise<AxiosResponse>((_, reject) => {
        failRefresh = () => reject(fail(config, 400))
      })

    const first = apiClient.get('/a')
    await vi.waitFor(() => expect(failRefresh).toBeDefined())
    const second = apiClient.get('/b')
    await vi.waitFor(() => expect(adapter).toHaveBeenCalledTimes(2))
    failRefresh()

    await expect(first).rejects.toMatchObject({ response: { status: 400 } })
    await expect(second).rejects.toMatchObject({ response: { status: 400 } })
  })
})
