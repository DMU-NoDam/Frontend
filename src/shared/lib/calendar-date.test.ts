import { describe, expect, it } from 'vitest'
import { isCalendarDate } from './calendar-date'

describe('calendar date validation', () => {
  it.each(['2026-01-01', '2026-12-31', '2024-02-29', '2000-02-29', '0099-01-01'])('%s는 실제 달력 날짜다', (value) => {
    expect(isCalendarDate(value)).toBe(true)
  })

  it.each([
    '2026-02-29', '2100-02-29', '2026-02-30', '2026-04-31',
    '2026-00-01', '2026-13-01', '2026-01-00', '2026-01-32',
  ])('%s의 잘못된 날짜를 자동 보정하지 않는다', (value) => {
    expect(isCalendarDate(value)).toBe(false)
  })

  it.each([
    '', '2026-1-01', '2026-01-1', '26-01-01', '2026/01/01',
    ' 2026-01-01', '2026-01-01 ', '2026-01-01T00:00:00Z',
    '2026-01-01\n', '2026-01-01extra',
  ])('%j는 날짜 전용 입력 형식이 아니다', (value) => {
    expect(isCalendarDate(value)).toBe(false)
  })
})
