import { describe, expect, it, vi } from 'vitest'
import { clearPendingTripForm, PENDING_TRIP_KEY, readPendingTripForm } from './pending-trip-storage'

function store(raw: string | null) {
  return { getItem: vi.fn(() => raw), removeItem: vi.fn() }
}

describe('pending form storage access', () => {
  it('정해진 키만 읽고 값이 없으면 빈 폼으로 시작한다', () => {
    const storage = store(null)
    expect(readPendingTripForm(() => storage)).toEqual({ ok: true, values: {} })
    expect(storage.getItem).toHaveBeenCalledExactlyOnceWith(PENDING_TRIP_KEY)
    expect(storage.removeItem).not.toHaveBeenCalled()
  })

  it('깨진 저장값은 복원 실패를 알리되 여기서 다른 키를 지우지 않는다', () => {
    const storage = store('{')
    expect(readPendingTripForm(() => storage)).toEqual({ ok: false, hadData: true })
    expect(storage.removeItem).not.toHaveBeenCalled()
  })

  it('저장소 getter가 거부되어도 폼 초기화가 예외로 종료되지 않는다', () => {
    const denied = () => { throw new Error('storage blocked') }
    expect(readPendingTripForm(denied)).toEqual({ ok: false, hadData: true })
    expect(clearPendingTripForm(denied)).toBe(false)
  })

  it('getItem 실패도 복원 실패 상태로 변환한다', () => {
    const storage = store(null)
    storage.getItem.mockImplementation(() => { throw new Error('read failed') })
    expect(readPendingTripForm(() => storage)).toEqual({ ok: false, hadData: true })
  })

  it('유효한 저장값을 읽으면 기존 폼 파서의 결과를 돌려준다', () => {
    const values = {
      uuid: '00000000-0000-4000-8000-000000000000', country: 'JP', region: ['jp-tokyo'],
      startDate: '2026-10-30', endDate: '2026-11-01', personCount: 1, hotel: [], selectedPlace: [],
    }
    expect(readPendingTripForm(() => store(JSON.stringify(values)))).toEqual({ ok: true, values })
  })

  it('정리 시 여행 폼 키만 삭제하고 삭제 결과를 반환한다', () => {
    const storage = store(null)
    expect(clearPendingTripForm(() => storage)).toBe(true)
    expect(storage.removeItem).toHaveBeenCalledExactlyOnceWith(PENDING_TRIP_KEY)
    expect(storage.getItem).not.toHaveBeenCalled()
  })

  it('삭제 권한이 없어도 호출자의 후속 처리로 돌아간다', () => {
    const storage = store(null)
    storage.removeItem.mockImplementation(() => { throw new Error('remove failed') })
    expect(clearPendingTripForm(() => storage)).toBe(false)
  })
})
