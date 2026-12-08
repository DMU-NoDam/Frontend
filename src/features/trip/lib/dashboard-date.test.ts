import { describe, expect, it } from 'vitest'
import { getDashboardToday, selectDashboardDate } from './dashboard-date'

describe('dashboard local calendar date', () => {
  it.each([
    [2026, 9, 31, 0, 1, '2026-10-31'],
    [2026, 9, 31, 23, 59, '2026-10-31'],
    [2027, 0, 1, 0, 0, '2027-01-01'],
    [2024, 1, 29, 0, 30, '2024-02-29'],
  ])('%i년 %i월 %i일 %i:%i의 현지 날짜를 유지한다', (year, month, day, hour, minute, expected) => {
    expect(getDashboardToday(new Date(year, month, day, hour, minute))).toBe(expected)
  })

})

describe('dashboard selected day precedence', () => {
  const dates = ['2026-10-30', '2026-10-31', '2026-11-01']

  it('사용자가 선택한 유효한 날짜는 오늘보다 우선한다', () => {
    expect(selectDashboardDate(dates, '2026-11-01', true, '2026-10-31')).toBe('2026-11-01')
  })

  it('여행 중이고 사용자 선택이 없으면 오늘의 일정을 표시한다', () => {
    expect(selectDashboardDate(dates, null, true, '2026-10-31')).toBe('2026-10-31')
  })

  it('다른 여행에서 남은 날짜는 무시하고 오늘을 표시한다', () => {
    expect(selectDashboardDate(dates, '2025-01-01', true, '2026-10-31')).toBe('2026-10-31')
  })

  it('오늘 일정이 없으면 첫 일정으로 돌아간다', () => {
    expect(selectDashboardDate(dates, null, true, '2026-11-05')).toBe('2026-10-30')
  })

  it('아직 시작하지 않은 여행은 첫 일정을 표시한다', () => {
    expect(selectDashboardDate(dates, null, false, '2026-10-31')).toBe('2026-10-30')
  })

  it('일정이 비어 있으면 유효하지 않은 선택값을 유지하지 않는다', () => {
    expect(selectDashboardDate([], '2026-10-31', true, '2026-10-31')).toBeNull()
  })
})
