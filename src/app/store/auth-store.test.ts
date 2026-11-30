import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { AuthSession } from '@/features/auth/types/auth-types'

const KEY = 'arubi-auth-session'

class MemoryStorage {
  private items = new Map<string, string>()
  getItem(key: string) {
    return this.items.get(key) ?? null
  }
  setItem(key: string, value: string) {
    this.items.set(key, value)
  }
  removeItem(key: string) {
    this.items.delete(key)
  }
}

let local: MemoryStorage
let session: MemoryStorage

// auth-store 는 모듈을 불러오는 순간 저장소를 읽고 window 에 리스너를 단다.
// 테스트마다 저장소를 새로 만든 뒤 모듈을 다시 불러온다.
const loadStore = async () => {
  vi.resetModules()
  const { useAuthStore } = await import('./auth-store')
  return useAuthStore
}

const persisted = (state: Record<string, unknown>) => JSON.stringify({ state, version: 0 })

const session1: AuthSession = {
  accessToken: 'access-1',
  refreshToken: 'refresh-1',
  user: { email: 'a@arubi.dev', name: '아루비', provider: 'google', oauthUser: true },
}

beforeEach(() => {
  local = new MemoryStorage()
  session = new MemoryStorage()
  vi.stubGlobal('window', {
    localStorage: local,
    sessionStorage: session,
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
  })
})

afterEach(() => {
  vi.unstubAllGlobals()
})

describe('useAuthStore 동작', () => {
  it('처음에는 로그아웃 상태', async () => {
    const store = await loadStore()

    expect(store.getState()).toMatchObject({
      accessToken: null,
      refreshToken: null,
      user: null,
      authMode: null,
      isAuthenticated: false,
    })
  })

  it('login 은 authMode 를 안 주면 oauth', async () => {
    const store = await loadStore()

    store.getState().login(session1)

    expect(store.getState()).toMatchObject({
      accessToken: 'access-1',
      refreshToken: 'refresh-1',
      authMode: 'oauth',
      isAuthenticated: true,
    })
  })

  it('login 은 받은 authMode 를 그대로', async () => {
    const store = await loadStore()

    store.getState().login({ ...session1, authMode: 'test' })

    expect(store.getState().authMode).toBe('test')
  })

  it('setTokens 는 토큰만 바꾼다', async () => {
    const store = await loadStore()
    store.getState().login(session1)

    store.getState().setTokens({ accessToken: 'access-2', refreshToken: 'refresh-2' })

    expect(store.getState()).toMatchObject({
      accessToken: 'access-2',
      refreshToken: 'refresh-2',
      user: session1.user,
      isAuthenticated: true,
    })
  })

  it('updateUser 는 user 에 덮어쓴다', async () => {
    const store = await loadStore()
    store.getState().login(session1)

    store.getState().updateUser({ name: '새 이름' })

    expect(store.getState().user).toEqual({ ...session1.user, name: '새 이름' })
  })

  it('updateUser 는 로그아웃 상태면 아무것도 안 한다', async () => {
    const store = await loadStore()

    store.getState().updateUser({ name: '새 이름' })

    expect(store.getState().user).toBeNull()
  })

  it('logout 은 로그아웃 상태로 되돌리고 과거 sessionStorage 값을 지운다', async () => {
    const store = await loadStore()
    store.getState().login(session1)
    session.setItem(KEY, 'legacy')

    store.getState().logout()

    expect(store.getState()).toMatchObject({
      accessToken: null,
      user: null,
      isAuthenticated: false,
    })
    expect(session.getItem(KEY)).toBeNull()
  })

  it('로그아웃해도 키를 지우지 않고 로그아웃 상태를 기록한다', async () => {
    const store = await loadStore()
    store.getState().login(session1)

    store.getState().logout()

    expect(JSON.parse(local.getItem(KEY)!).state.isAuthenticated).toBe(false)
  })
})

describe('useAuthStore 저장', () => {
  it('login 하면 localStorage 에 저장한다 (함수는 빼고)', async () => {
    const store = await loadStore()

    store.getState().login(session1)

    const saved = JSON.parse(local.getItem(KEY)!)
    expect(saved.state).toEqual({
      accessToken: 'access-1',
      refreshToken: 'refresh-1',
      user: session1.user,
      authMode: 'oauth',
      isAuthenticated: true,
    })
  })

  it('저장된 로그인 상태로 시작한다', async () => {
    local.setItem(
      KEY,
      persisted({
        accessToken: 'saved',
        refreshToken: 'saved-refresh',
        user: session1.user,
        authMode: 'oauth',
        isAuthenticated: true,
      }),
    )

    const store = await loadStore()

    expect(store.getState()).toMatchObject({ accessToken: 'saved', isAuthenticated: true })
  })

  it('authMode 가 없는 과거 데이터도 읽는다', async () => {
    local.setItem(
      KEY,
      persisted({
        accessToken: 'saved',
        refreshToken: 'saved-refresh',
        user: session1.user,
        isAuthenticated: true,
      }),
    )

    const store = await loadStore()

    expect(store.getState().accessToken).toBe('saved')
  })

  it('깨진 JSON 은 로그아웃 상태로 시작한다', async () => {
    local.setItem(KEY, '{not json')

    const store = await loadStore()

    expect(store.getState().isAuthenticated).toBe(false)
  })

  it('형태가 다르면 로그아웃 상태로 시작한다', async () => {
    local.setItem(
      KEY,
      persisted({ accessToken: 123, refreshToken: null, user: null, isAuthenticated: true }),
    )

    const store = await loadStore()

    expect(store.getState()).toMatchObject({ accessToken: null, isAuthenticated: false })
  })

  it('모르는 authMode 는 로그아웃 상태로 시작한다', async () => {
    local.setItem(
      KEY,
      persisted({
        accessToken: 'saved',
        refreshToken: null,
        user: null,
        authMode: 'admin',
        isAuthenticated: true,
      }),
    )

    const store = await loadStore()

    expect(store.getState().isAuthenticated).toBe(false)
  })

  it('저장소 접근이 예외를 던져도 메모리 상태로 동작한다', async () => {
    vi.stubGlobal('window', {
      get localStorage(): Storage {
        throw new Error('SecurityError')
      },
      get sessionStorage(): Storage {
        throw new Error('SecurityError')
      },
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
    })

    const store = await loadStore()
    store.getState().login(session1)

    expect(store.getState().isAuthenticated).toBe(true)
  })
})

describe('sessionStorage 이전', () => {
  const legacyState = {
    accessToken: 'legacy',
    refreshToken: 'legacy-refresh',
    user: session1.user,
    isAuthenticated: true,
  }

  it('sessionStorage 의 과거 로그인을 localStorage 로 옮긴다', async () => {
    session.setItem(KEY, persisted(legacyState))

    const store = await loadStore()

    expect(store.getState().accessToken).toBe('legacy')
    expect(session.getItem(KEY)).toBeNull()
  })

  it('localStorage 에 유효한 값이 있으면 그쪽이 우선이고 과거 값은 지운다', async () => {
    local.setItem(KEY, persisted({ ...legacyState, accessToken: 'current' }))
    session.setItem(KEY, persisted(legacyState))

    const store = await loadStore()

    expect(store.getState().accessToken).toBe('current')
    expect(session.getItem(KEY)).toBeNull()
  })

  it('과거 값이 깨져 있으면 옮기지 않고 그대로 둔다', async () => {
    session.setItem(KEY, '{not json')

    const store = await loadStore()

    expect(store.getState().isAuthenticated).toBe(false)
    expect(session.getItem(KEY)).toBe('{not json')
  })
})
