import type { QueryClient } from '@tanstack/react-query'
import { tripKeys } from './trip-keys'

// 기본 정보/확정 여부 수정 후 목록과 상세를 함께 갱신한다.
// 기존 mutation과 같이 재조회를 기다리지 않고 성공 처리를 마친다.
export function invalidateTripSummary(queryClient: QueryClient, tripId: string): void {
  void queryClient.invalidateQueries({ queryKey: tripKeys.list() })
  void queryClient.invalidateQueries({ queryKey: tripKeys.detail(tripId) })
}
