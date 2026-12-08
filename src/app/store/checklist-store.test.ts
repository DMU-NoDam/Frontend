import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

const KEY = 'arubi-checklist'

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

// persist 는 store 를 만드는 순간 저장소를 읽는다.
// 테스트마다 저장소를 새로 만든 뒤 모듈을 다시 불러온다.
const loadStore = async () => {
  vi.resetModules()
  return import('./checklist-store')
}

beforeEach(() => {
  local = new MemoryStorage()
  vi.stubGlobal('localStorage', local)
})

afterEach(() => {
  vi.unstubAllGlobals()
})

describe('createDefaultChecklist', () => {
  it('고정 id 를 가진 기본 항목을 체크 안 된 상태로 만든다', async () => {
    const { createDefaultChecklist } = await loadStore()

    expect(createDefaultChecklist()).toEqual([
      { id: 'default-0', label: '여권', checked: false },
      { id: 'default-1', label: '충전기', checked: false },
      { id: 'default-2', label: '세면도구', checked: false },
      { id: 'default-3', label: '어댑터', checked: false },
      { id: 'default-4', label: '상비약', checked: false },
    ])
  })

  it('부를 때마다 새 배열을 만든다', async () => {
    const { createDefaultChecklist } = await loadStore()

    expect(createDefaultChecklist()).not.toBe(createDefaultChecklist())
  })
})

describe('useChecklistStore 동작', () => {
  it('처음에는 저장된 여행이 없다', async () => {
    const { useChecklistStore } = await loadStore()

    expect(useChecklistStore.getState().itemsByTrip).toEqual({})
  })

  it('addItem 은 기본 목록 뒤에 체크 안 된 항목을 붙인다', async () => {
    vi.stubGlobal('crypto', { randomUUID: () => 'new-id' })
    const { useChecklistStore, createDefaultChecklist } = await loadStore()

    useChecklistStore.getState().addItem('trip-1', '선크림')

    expect(useChecklistStore.getState().itemsByTrip['trip-1']).toEqual([
      ...createDefaultChecklist(),
      { id: 'new-id', label: '선크림', checked: false },
    ])
  })

  it('toggleItem 은 기본 항목도 체크를 뒤집는다', async () => {
    const { useChecklistStore } = await loadStore()

    useChecklistStore.getState().toggleItem('trip-1', 'default-0')
    expect(useChecklistStore.getState().itemsByTrip['trip-1'][0].checked).toBe(true)

    useChecklistStore.getState().toggleItem('trip-1', 'default-0')
    expect(useChecklistStore.getState().itemsByTrip['trip-1'][0].checked).toBe(false)
  })

  it('removeItem 은 해당 항목만 지운다', async () => {
    const { useChecklistStore } = await loadStore()

    useChecklistStore.getState().removeItem('trip-1', 'default-1')

    expect(useChecklistStore.getState().itemsByTrip['trip-1'].map((item) => item.id)).toEqual([
      'default-0',
      'default-2',
      'default-3',
      'default-4',
    ])
  })

  it('없는 id 를 바꾸면 기본 목록을 그대로 저장한다', async () => {
    const { useChecklistStore, createDefaultChecklist } = await loadStore()

    useChecklistStore.getState().toggleItem('trip-1', 'missing')

    expect(useChecklistStore.getState().itemsByTrip['trip-1']).toEqual(createDefaultChecklist())
  })

  it('여행마다 목록을 따로 관리한다', async () => {
    const { useChecklistStore } = await loadStore()

    useChecklistStore.getState().toggleItem('trip-1', 'default-0')
    useChecklistStore.getState().removeItem('trip-2', 'default-0')

    const { itemsByTrip } = useChecklistStore.getState()
    expect(itemsByTrip['trip-1']).toHaveLength(5)
    expect(itemsByTrip['trip-1'][0].checked).toBe(true)
    expect(itemsByTrip['trip-2']).toHaveLength(4)
    expect(itemsByTrip['trip-2'][0].id).toBe('default-1')
  })
})

describe('useChecklistStore 저장', () => {
  it('손상된 저장 state가 action을 덮어쓰지 않고 복원 후에도 편집된다', async () => {
    local.setItem(KEY, JSON.stringify({ version: 0, state: {
      itemsByTrip: { broken: null, valid: [{ id: 'a', label: '우산', checked: true }] },
      toggleItem: 'not-a-function',
    } }))
    const { useChecklistStore } = await loadStore()
    useChecklistStore.getState().toggleItem('valid', 'a')
    useChecklistStore.getState().toggleItem('broken', 'default-0')
    expect(useChecklistStore.getState().itemsByTrip.valid[0].checked).toBe(false)
    expect(useChecklistStore.getState().itemsByTrip.broken[0].checked).toBe(true)
  })

  it('바꾸면 localStorage 에 itemsByTrip 을 저장한다', async () => {
    const { useChecklistStore } = await loadStore()

    useChecklistStore.getState().toggleItem('trip-1', 'default-0')

    const saved = JSON.parse(local.getItem(KEY)!)
    expect(saved.state).toEqual({ itemsByTrip: useChecklistStore.getState().itemsByTrip })
  })

  it('저장된 목록으로 시작한다', async () => {
    const items = [{ id: 'a', label: '우산', checked: true }]
    local.setItem(KEY, JSON.stringify({ state: { itemsByTrip: { 'trip-1': items } }, version: 0 }))

    const { useChecklistStore } = await loadStore()

    expect(useChecklistStore.getState().itemsByTrip).toEqual({ 'trip-1': items })
  })
})
