import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { tripSummary } from '@/features/trip/testing/trip-fixtures'
import { getLocalToday, selectToolTrip, updateToolSearchParam } from './tool-selection'

describe('여행 도구의 여행 선택', () => {
  beforeEach(() => {
    vi.useFakeTimers()
    vi.setSystemTime(new Date(2026, 9, 15, 12))
  })
  afterEach(() => vi.useRealTimers())

  const upcoming = tripSummary('upcoming', { startDate: '2026-10-18', endDate: '2026-10-20' })
  const active = tripSummary('active', { startDate: '2026-10-14', endDate: '2026-10-16' })

  it('사용자가 고른 여행은 진행 중 여행보다 우선한다', () => {
    expect(selectToolTrip([active, upcoming], 'upcoming')).toBe(upcoming)
  })

  it.each([null, '', 'removed'])('선택 ID %j가 없으면 진행 중 여행을 고른다', (selected) => {
    expect(selectToolTrip([upcoming, active], selected)).toBe(active)
  })

  it('진행 중인 여행이 여러 개면 입력 목록의 첫 일치 항목을 사용한다', () => {
    const other = tripSummary('other', { startDate: '2026-10-15', endDate: '2026-10-15' })
    expect(selectToolTrip([other, active], null)).toBe(other)
  })

  it('진행 중인 여행이 없으면 호출부가 정렬한 첫 여행을 사용한다', () => {
    const later = tripSummary('later', { startDate: '2026-11-01', endDate: '2026-11-03' })
    expect(selectToolTrip([upcoming, later], null)).toBe(upcoming)
  })

  it('목록을 정렬하거나 선택한 객체를 복제하지 않는다', () => {
    const input = [upcoming, active]
    const before = structuredClone(input)
    expect(selectToolTrip(input, null)).toBe(active)
    expect(input).toEqual(before)
  })

  it('빈 목록은 여행을 선택하지 않는다', () => {
    expect(selectToolTrip([], 'missing')).toBeUndefined()
  })
})

describe('여행 도구 URL 매개변수', () => {
  it('여행만 교체하고 장면 및 외부 매개변수는 유지한다', () => {
    const current = new URLSearchParams('trip=old&scene=rain&tag=a&tag=b')
    const next = updateToolSearchParam(current, 'trip', 'new')
    expect(next.get('trip')).toBe('new')
    expect(next.get('scene')).toBe('rain')
    expect(next.getAll('tag')).toEqual(['a', 'b'])
    expect(current.toString()).toBe('trip=old&scene=rain&tag=a&tag=b')
    expect(next).not.toBe(current)
  })

  it('null은 같은 키의 모든 값을 삭제한다', () => {
    const next = updateToolSearchParam(new URLSearchParams('trip=a&trip=b&scene=snow'), 'trip', null)
    expect(next.has('trip')).toBe(false)
    expect(next.get('scene')).toBe('snow')
  })

  it('빈 문자열은 삭제와 구분한다', () => {
    const next = updateToolSearchParam(new URLSearchParams(), 'trip', '')
    expect(next.has('trip')).toBe(true)
    expect(next.get('trip')).toBe('')
  })

  it('입력값의 특수문자를 다른 매개변수로 해석하지 않는다', () => {
    const next = updateToolSearchParam(new URLSearchParams('scene=clear'), 'trip', 'a&scene=storm#x')
    expect(next.get('trip')).toBe('a&scene=storm#x')
    expect(next.get('scene')).toBe('clear')
    expect([...next.keys()]).toEqual(['scene', 'trip'])
  })

  it('없는 키 삭제도 새로운 객체를 반환하며 기존 값은 보존한다', () => {
    const current = new URLSearchParams('scene=fog')
    const next = updateToolSearchParam(current, 'trip', null)
    expect(next).not.toBe(current)
    expect(next.toString()).toBe(current.toString())
  })
})

describe('날씨 조회용 로컬 날짜', () => {
  afterEach(() => vi.useRealTimers())

  it.each([
    { parts: [2026, 0, 1, 0, 1], expected: '2026-01-01' },
    { parts: [2026, 9, 12, 8, 59], expected: '2026-10-12' },
    { parts: [2026, 11, 31, 23, 59], expected: '2026-12-31' },
    { parts: [2028, 1, 29, 12, 0], expected: '2028-02-29' },
  ])('$expected의 현지 달력 날짜를 반환한다', ({ parts, expected }) => {
    vi.useFakeTimers()
    vi.setSystemTime(new Date(parts[0], parts[1], parts[2], parts[3], parts[4]))
    expect(getLocalToday()).toBe(expected)
  })
})
