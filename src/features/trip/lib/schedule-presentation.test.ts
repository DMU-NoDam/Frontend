import { describe, expect, it } from 'vitest'
import { placePlan } from '../testing/plan-fixtures'
import { formatDateLabel, formatDistance, formatDuration, getSortedDates, groupByDate } from './schedule-presentation'

describe('이동 거리 표시 단위', () => {
  it.each([
    [0, '0m'], [1, '1m'], [999, '999m'], [999.5, '999.5m'],
    [1000, '1.0km'], [1049, '1.0km'], [1150, '1.1km'],
    [1500, '1.5km'], [10000, '10.0km'], [12345, '12.3km'],
  ])('%s미터를 %s로 표시한다', (meters, expected) => {
    expect(formatDistance(meters)).toBe(expected)
  })
})

describe('이동 시간 반올림과 시간 단위', () => {
  it.each([
    [0, '0분'], [29, '0분'], [30, '1분'], [59, '1분'], [60, '1분'],
    [89, '1분'], [90, '2분'], [3539, '59분'], [3540, '59분'],
    [3569, '59분'], [3570, '1시간'], [3600, '1시간'],
    [3630, '1시간 1분'], [5400, '1시간 30분'], [7200, '2시간'],
    [86400, '24시간'],
  ])('%s초를 %s로 표시한다', (seconds, expected) => {
    expect(formatDuration(seconds)).toBe(expected)
  })
})

describe('일정 날짜 목록', () => {
  it('중복을 제거하고 연도 경계를 포함해 날짜를 정렬한다', () => {
    const plans = [
      placePlan(1, 10, 1, { date: '2027-01-01' }),
      placePlan(2, 20, 2, { date: '2026-12-31' }),
      placePlan(3, 20, 1, { date: '2026-12-31' }),
    ]
    const before = structuredClone(plans)
    expect(getSortedDates(plans)).toEqual(['2026-12-31', '2027-01-01'])
    expect(plans).toEqual(before)
  })

  it('같은 날짜에서는 입력 순서를 유지하고 장소 객체를 복제하지 않는다', () => {
    const first = placePlan(1, 10, 3)
    const second = placePlan(2, 10, 1)
    const other = placePlan(3, 20, 1, { date: '2026-12-02' })
    const grouped = groupByDate([first, other, second])
    expect([...grouped.keys()]).toEqual(['2026-12-01', '2026-12-02'])
    expect(grouped.get('2026-12-01')).toEqual([first, second])
    expect(grouped.get('2026-12-01')![0]).toBe(first)
    expect(grouped.get('2026-12-02')![0]).toBe(other)
  })

  it('다른 DatePlan ID도 같은 date이면 같은 표시 그룹으로 모은다', () => {
    const plans = [placePlan(1, 10, 1), placePlan(2, 20, 1)]
    expect(groupByDate(plans).get('2026-12-01')).toEqual(plans)
  })

  it('그룹 목록을 수정해도 원본 배열은 유지한다', () => {
    const input = [placePlan(1, 10, 1), placePlan(2, 10, 2)]
    const grouped = groupByDate(input)
    grouped.get('2026-12-01')!.pop()
    expect(input).toHaveLength(2)
  })

  it('빈 일정은 빈 날짜 목록과 그룹을 반환한다', () => {
    expect(getSortedDates([])).toEqual([])
    expect(groupByDate([]).size).toBe(0)
  })
})

describe('선택 날짜 제목', () => {
  it.each([
    ['2026-01-01', '1월 1일'],
    ['2026-10-12', '10월 12일'],
    ['2026-12-31', '12월 31일'],
    ['2028-02-29', '2월 29일'],
  ])('%s를 로컬 자정 기준으로 표시한다', (date, expected) => {
    expect(formatDateLabel(date)).toBe(expected)
  })
})
