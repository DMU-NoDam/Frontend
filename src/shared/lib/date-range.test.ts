import { describe, expect, it } from 'vitest'
import {
  addDays, formatDateDisplay, getDaysInMonth, getFirstDayOfWeek, resolveDateRange, toDateStr,
} from './date-range'

describe('calendar month boundaries', () => {
  it.each([
    [2026, 0, 31], [2026, 1, 28], [2024, 1, 29],
    [2000, 1, 29], [2100, 1, 28], [2026, 3, 30], [2026, 11, 31],
  ])('%i년 %i월의 일수는 %i', (year, month, count) => {
    expect(getDaysInMonth(year, month)).toBe(count)
  })

  it.each([
    [2026, 5, 0], [2026, 8, 1], [2026, 3, 2], [2026, 0, 3],
    [2026, 4, 4], [2026, 7, 5], [2026, 1, 6],
  ])('월요일 시작 달력의 %i년 %i월 첫 칸은 %i', (year, month, index) => {
    expect(getFirstDayOfWeek(year, month)).toBe(index)
  })

  it('월 인덱스를 날짜 문자열의 1부터 시작하는 월로 변환한다', () => {
    expect(toDateStr(2026, 0, 9)).toBe('2026-01-09')
    expect(toDateStr(2026, 11, 31)).toBe('2026-12-31')
  })
})

describe('calendar day arithmetic', () => {
  it.each([
    ['2026-01-31', 1, '2026-02-01'],
    ['2024-02-28', 1, '2024-02-29'],
    ['2024-02-28', 2, '2024-03-01'],
    ['2026-02-28', 1, '2026-03-01'],
    ['2026-12-31', 1, '2027-01-01'],
    ['2026-01-01', -1, '2025-12-31'],
    ['2024-03-01', -1, '2024-02-29'],
    ['2026-10-21', 0, '2026-10-21'],
    ['2026-03-07', 2, '2026-03-09'],
    ['2026-10-31', 2, '2026-11-02'],
  ])('%s에서 %i일 이동하면 %s', (start, offset, expected) => {
    expect(addDays(start, offset)).toBe(expected)
  })

  it('로컬 요일을 표시하고 선택 전에는 빈 문자열을 표시한다', () => {
    expect(formatDateDisplay('')).toBe('')
    expect(formatDateDisplay('2026-10-21')).toBe('10.21 (수)')
    expect(formatDateDisplay('2027-01-03')).toBe('1.03 (일)')
  })
})

describe('inclusive seven-day selection', () => {
  it('같은 날을 두 번 누르면 당일 여행이다', () => {
    expect(resolveDateRange('2026-10-21', '2026-10-21'))
      .toEqual(['2026-10-21', '2026-10-21'])
  })

  it('선택 순서가 반대여도 시간 순서로 반환한다', () => {
    expect(resolveDateRange('2026-10-25', '2026-10-21'))
      .toEqual(['2026-10-21', '2026-10-25'])
  })

  it('시작일을 포함한 7일은 그대로 유지하고 8일부터 자른다', () => {
    expect(resolveDateRange('2026-10-21', '2026-10-27'))
      .toEqual(['2026-10-21', '2026-10-27'])
    expect(resolveDateRange('2026-10-21', '2026-10-28'))
      .toEqual(['2026-10-21', '2026-10-27'])
  })

  it('역순으로 먼 날짜를 골라도 더 이른 날짜부터 7일로 제한한다', () => {
    expect(resolveDateRange('2026-12-15', '2026-11-01'))
      .toEqual(['2026-11-01', '2026-11-07'])
  })

  it.each([
    ['2024-02-26', '2024-03-20', '2024-03-03'],
    ['2026-02-26', '2026-03-20', '2026-03-04'],
    ['2026-12-29', '2027-01-20', '2027-01-04'],
  ])('월·연도 경계를 넘는 %s 선택도 7일 제한을 적용한다', (start, end, expectedEnd) => {
    expect(resolveDateRange(start, end)).toEqual([start, expectedEnd])
  })
})
