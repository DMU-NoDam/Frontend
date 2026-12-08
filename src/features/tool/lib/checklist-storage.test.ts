import { describe, expect, it } from 'vitest'
import { getStoredChecklist, restoreChecklistItems } from './checklist-storage'

describe('checklist stored data restoration', () => {
  const item = { id: 'umbrella', label: '우산', checked: true }

  it.each([null, undefined, false, 42, 'text', [], {}].map((state) => ({ state })))('state $state가 잘못되어도 빈 목록으로 복원한다', ({ state }) => {
    expect(restoreChecklistItems(state)).toEqual({})
  })

  it.each([null, 1, 'items', []].map((itemsByTrip) => ({ itemsByTrip })))('itemsByTrip $itemsByTrip의 형태를 확인한다', (state) => {
    expect(restoreChecklistItems(state)).toEqual({})
  })

  it('한 여행의 손상이 다른 여행의 체크 상태를 지우지 않는다', () => {
    expect(restoreChecklistItems({ itemsByTrip: { broken: null, valid: [item], empty: [] } }))
      .toEqual({ valid: [item], empty: [] })
  })

  it('항목의 필수 필드가 손상되었으면 해당 항목만 제외한다', () => {
    const items = [null, {}, { ...item, id: '' }, { ...item, checked: 'true' },
      { ...item, label: 3 }, { ...item, id: 1 }, item]
    expect(restoreChecklistItems({ itemsByTrip: { trip: items } })).toEqual({ trip: [item] })
  })

  it('중복 ID는 최초 항목만 남겨 한 번에 두 항목이 토글되지 않게 한다', () => {
    const later = { ...item, checked: false, label: '다른 우산' }
    const another = { id: 'passport', label: '여권', checked: false }
    expect(restoreChecklistItems({ itemsByTrip: { trip: [item, later, another] } }))
      .toEqual({ trip: [item, another] })
  })

  it('명시적으로 비운 목록을 기본 목록으로 되돌리지 않는다', () => {
    const result = restoreChecklistItems({ itemsByTrip: { trip: [] } })
    expect(getStoredChecklist(result, 'trip')).toEqual([])
    expect(getStoredChecklist(result, 'new-trip')).toBeUndefined()
  })

  it('필요한 필드만 복사하며 입력 객체와 항목을 공유하지 않는다', () => {
    const stored = { itemsByTrip: { trip: [{ ...item, extra: 'unused' }] }, addItem: 'broken-action' }
    const result = restoreChecklistItems(stored)
    expect(result).toEqual({ trip: [item] })
    expect(result.trip[0]).not.toBe(stored.itemsByTrip.trip[0])
    result.trip[0].checked = false
    expect(stored.itemsByTrip.trip[0].checked).toBe(true)
  })

  it('상속 속성은 여행 목록이 아니지만 같은 이름의 실제 저장 키는 보존한다', () => {
    expect(getStoredChecklist({}, 'constructor')).toBeUndefined()
    const persisted: unknown = JSON.parse('{"itemsByTrip":{"__proto__":[],"constructor":[]}}')
    const result = restoreChecklistItems(persisted)
    expect(getStoredChecklist(result, '__proto__')).toEqual([])
    expect(getStoredChecklist(result, 'constructor')).toEqual([])
    expect(Object.getPrototypeOf(result)).toBe(Object.prototype)
  })
})
