import type { TripSummary } from '../types/trip-types'

// 'yyyy-MM-dd' → '2026.09'
export function formatYearMonth(date: string): string {
  const [year, month] = date.split('-')
  return `${year}.${month}`
}

// '2026-09-12', '2026-09-14' → '2026.09.12 – 09.14' (해가 바뀌면 끝 날짜에도 연도를 붙인다)
export function formatPeriod(startDate: string, endDate: string): string {
  const [startYear, startMonth, startDay] = startDate.split('-')
  const [endYear, endMonth, endDay] = endDate.split('-')
  const end = startYear === endYear ? `${endMonth}.${endDay}` : `${endYear}.${endMonth}.${endDay}`
  return `${startYear}.${startMonth}.${startDay} – ${end}`
}

export function chunk<T>(items: T[], size: number): T[][] {
  return Array.from({ length: Math.ceil(items.length / size) }, (_, i) => items.slice(i * size, i * size + size))
}

// 출발한 해별로 묶는다 (trips가 최근 순이라 해도 최근 순)
export function groupByYear(trips: TripSummary[]): [string, TripSummary[]][] {
  const groups = new Map<string, TripSummary[]>()
  for (const trip of trips) {
    const year = trip.startDate.slice(0, 4)
    const group = groups.get(year)
    if (group) group.push(trip)
    else groups.set(year, [trip])
  }
  return [...groups]
}

