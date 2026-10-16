import type { TripSummary } from '../types/trip-types'

// 도시 목록·여권·여행 도구의 선택 규칙을 검증하기 위한 기본 여행.
export function tripSummary(id: string, overrides: Partial<TripSummary> = {}): TripSummary {
  return {
    id,
    name: `여행 ${id}`,
    personCount: 2,
    scheduleType: 'NORMAL',
    tripThemeType: 'FOOD',
    priceType: 'NORMAL',
    startDate: '2026-10-12',
    endDate: '2026-10-14',
    fixed: true,
    regionCodes: ['jp-tokyo'],
    ...overrides,
  }
}
