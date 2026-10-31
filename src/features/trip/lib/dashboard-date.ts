import { toDateStr } from '@/shared/lib/date-range'

// 여행 진행 여부와 같은 브라우저 현지 날짜 기준으로 오늘의 일정을 선택한다.
export function getDashboardToday(date = new Date()): string {
  return toDateStr(date.getFullYear(), date.getMonth(), date.getDate())
}

export function selectDashboardDate(
  dates: string[],
  userSelectedDate: string | null,
  isActive: boolean,
  today: string,
): string | null {
  if (userSelectedDate && dates.includes(userSelectedDate)) return userSelectedDate
  if (isActive && dates.includes(today)) return today
  return dates[0] ?? null
}
