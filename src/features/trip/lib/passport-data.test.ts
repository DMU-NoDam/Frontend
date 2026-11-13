import { describe, expect, it } from 'vitest'
import { tripSummary } from '../testing/trip-fixtures'
import { chunk, formatPeriod, formatYearMonth, groupByYear } from './passport-data'

describe('여권 날짜 표기', () => {
  it.each([
    ['2026-01-09', '2026.01'],
    ['2026-10-12', '2026.10'],
    ['2028-02-29', '2028.02'],
  ])('%s의 연월은 %s', (date, expected) => {
    expect(formatYearMonth(date)).toBe(expected)
  })

  it.each([
    ['2026-10-12', '2026-10-14', '2026.10.12 – 10.14'],
    ['2026-10-31', '2026-11-02', '2026.10.31 – 11.02'],
    ['2026-12-31', '2027-01-02', '2026.12.31 – 2027.01.02'],
    ['2026-10-12', '2026-10-12', '2026.10.12 – 10.12'],
  ])('%s부터 %s까지 표시', (start, end, expected) => {
    expect(formatPeriod(start, end)).toBe(expected)
  })
})

describe('여권 페이지 분할', () => {
  it.each([
    { count: 0, lengths: [] },
    { count: 1, lengths: [1] },
    { count: 5, lengths: [5] },
    { count: 6, lengths: [6] },
    { count: 7, lengths: [6, 1] },
    { count: 12, lengths: [6, 6] },
    { count: 13, lengths: [6, 6, 1] },
  ])('$count개 도장을 여섯 개씩 나눈다', ({ count, lengths }) => {
    const trips = Array.from({ length: count }, (_, index) => tripSummary(String(index)))
    const pages = chunk(trips, 6)
    expect(pages.map((page) => page.length)).toEqual(lengths)
    expect(pages.flat()).toEqual(trips)
    pages.flat().forEach((trip, index) => expect(trip).toBe(trips[index]))
  })

  it('페이지 배열을 변경해도 원본 목록이 변하지 않는다', () => {
    const input = [tripSummary('a'), tripSummary('b'), tripSummary('c')]
    const pages = chunk(input, 2)
    pages[0].pop()
    expect(input.map((trip) => trip.id)).toEqual(['a', 'b', 'c'])
    expect(pages[1].map((trip) => trip.id)).toEqual(['c'])
  })
})

describe('출발 연도별 목록', () => {
  it('연도는 처음 나타난 순서, 같은 연도 여행은 입력 순서를 유지한다', () => {
    const trips = [
      tripSummary('new', { startDate: '2027-01-01' }),
      tripSummary('old-first', { startDate: '2026-12-31' }),
      tripSummary('old-second', { startDate: '2026-01-01' }),
      tripSummary('new-again', { startDate: '2027-02-01' }),
    ]
    const before = structuredClone(trips)
    const grouped = groupByYear(trips)
    expect(grouped.map(([year]) => year)).toEqual(['2027', '2026'])
    expect(grouped[0][1].map((trip) => trip.id)).toEqual(['new', 'new-again'])
    expect(grouped[1][1].map((trip) => trip.id)).toEqual(['old-first', 'old-second'])
    expect(grouped[0][1][0]).toBe(trips[0])
    expect(trips).toEqual(before)
  })

  it('연도를 넘는 여행은 도착 연도가 아닌 출발 연도로 묶는다', () => {
    const trip = tripSummary('year-end', { startDate: '2026-12-31', endDate: '2027-01-03' })
    expect(groupByYear([trip])).toEqual([['2026', [trip]]])
  })

  it('빈 목록은 그룹을 만들지 않는다', () => {
    expect(groupByYear([])).toEqual([])
  })

  it('그룹은 호출마다 새로 만들어 이전 결과의 수정이 전파되지 않는다', () => {
    const trip = tripSummary('a')
    const first = groupByYear([trip])
    const second = groupByYear([trip])
    first[0][1].pop()
    expect(second[0][1]).toEqual([trip])
  })
})
