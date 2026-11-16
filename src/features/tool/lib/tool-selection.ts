import type { TripSummary } from '@/features/trip/types/trip-types'
import { isTripActive } from '@/features/trip/lib/trip-date'

// 입력 목록은 호출부에서 아직 끝나지 않은 확정 여행으로 제한한다.
export function selectToolTrip(trips: TripSummary[], selectedTripId: string | null): TripSummary | undefined {
  return trips.find((trip) => trip.id === selectedTripId)
    ?? trips.find((trip) => isTripActive(trip.startDate, trip.endDate))
    ?? trips[0]
}

export function updateToolSearchParam(params: URLSearchParams, key: string, value: string | null): URLSearchParams {
  const next = new URLSearchParams(params)
  if (value === null) next.delete(key)
  else next.set(key, value)
  return next
}

// UTC 문자열 대신 브라우저의 로컬 날짜로 조회한다.
export function getLocalToday(): string {
  const now = new Date()
  const month = String(now.getMonth() + 1).padStart(2, '0')
  const day = String(now.getDate()).padStart(2, '0')
  return `${now.getFullYear()}-${month}-${day}`
}
