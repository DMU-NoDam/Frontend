import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

const KEY = 'arubi-trip-creation'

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

let session: MemoryStorage

// persist 는 store 를 만드는 순간 저장소를 읽는다.
// 테스트마다 저장소를 새로 만든 뒤 모듈을 다시 불러온다.
const loadStore = async () => {
  vi.resetModules()
  const { useTripCreationStore } = await import('./trip-creation-store')
  return useTripCreationStore
}

const initial = { tripId: null, startedAt: null, attempt: 0, status: 'pending', isError: false }

beforeEach(() => {
  session = new MemoryStorage()
  vi.stubGlobal('sessionStorage', session)
  vi.useFakeTimers()
  vi.setSystemTime(1000)
})

afterEach(() => {
  vi.useRealTimers()
  vi.unstubAllGlobals()
})

describe('useTripCreationStore 동작', () => {
  it('처음에는 진행 중인 생성이 없다', async () => {
    const store = await loadStore()

    expect(store.getState()).toMatchObject(initial)
  })

  it('start 는 tripId 와 시작 시각을 기록하고 상태를 초기화한다', async () => {
    const store = await loadStore()
    store.getState().setStatus('failed', true)

    store.getState().start('trip-1')

    expect(store.getState()).toMatchObject({
      tripId: 'trip-1',
      startedAt: 1000,
      attempt: 0,
      status: 'pending',
      isError: false,
    })
  })

  it('retry 는 attempt 를 올리고 시작 시각과 상태를 새로 잡는다', async () => {
    const store = await loadStore()
    store.getState().start('trip-1')
    store.getState().setStatus('timeout', true)
    vi.setSystemTime(5000)

    store.getState().retry()

    expect(store.getState()).toMatchObject({
      tripId: 'trip-1',
      startedAt: 5000,
      attempt: 1,
      status: 'pending',
      isError: false,
    })
  })

  it('retry 는 진행 중인 trip 이 없으면 아무것도 안 한다', async () => {
    const store = await loadStore()
    store.getState().setStatus('failed', true)

    store.getState().retry()

    expect(store.getState()).toMatchObject({
      tripId: null,
      startedAt: null,
      attempt: 0,
      status: 'failed',
      isError: true,
    })
  })

  it('setStatus 는 상태와 오류 여부만 바꾼다', async () => {
    const store = await loadStore()
    store.getState().start('trip-1')

    store.getState().setStatus('done', false)

    expect(store.getState()).toMatchObject({ tripId: 'trip-1', startedAt: 1000, status: 'done' })
  })

  it('clear 는 처음 상태로 되돌린다', async () => {
    const store = await loadStore()
    store.getState().start('trip-1')
    store.getState().retry()
    store.getState().setStatus('failed', true)

    store.getState().clear()

    expect(store.getState()).toMatchObject(initial)
  })
})

describe('useTripCreationStore 저장', () => {
  it('바꾸면 sessionStorage 에 저장한다 (함수는 빼고)', async () => {
    const store = await loadStore()

    store.getState().start('trip-1')

    const saved = JSON.parse(session.getItem(KEY)!)
    expect(saved.state).toEqual({
      tripId: 'trip-1',
      startedAt: 1000,
      attempt: 0,
      status: 'pending',
      isError: false,
    })
  })

  it('저장된 진행 상태로 시작한다', async () => {
    session.setItem(
      KEY,
      JSON.stringify({
        state: { tripId: 'trip-9', startedAt: 500, attempt: 2, status: 'pending', isError: false },
        version: 0,
      }),
    )

    const store = await loadStore()

    expect(store.getState()).toMatchObject({ tripId: 'trip-9', startedAt: 500, attempt: 2 })
  })
})
