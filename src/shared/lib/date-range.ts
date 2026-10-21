const DAY_SHORT = ['일', '월', '화', '수', '목', '금', '토']

export function toDateStr(year: number, month: number, day: number): string {
  return `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`
}

export function getDaysInMonth(year: number, month: number): number {
  return new Date(year, month + 1, 0).getDate()
}

export function addDays(dateStr: string, days: number): string {
  const [y, m, d] = dateStr.split('-').map(Number)
  const date = new Date(y, m - 1, d)
  date.setDate(date.getDate() + days)
  return toDateStr(date.getFullYear(), date.getMonth(), date.getDate())
}

// Monday-first: Monday=0 … Sunday=6
export function getFirstDayOfWeek(year: number, month: number): number {
  const day = new Date(year, month, 1).getDay()
  return (day + 6) % 7
}

export function formatDateDisplay(dateStr: string): string {
  if (!dateStr) return ''
  const [y, m, d] = dateStr.split('-').map(Number)
  const dayName = DAY_SHORT[new Date(y, m - 1, d).getDay()]
  return `${m}.${String(d).padStart(2, '0')} (${dayName})`
}

// 시작일을 포함해 최대 7일. 두 번째 선택이 더 이르면 시작과 끝을 교환한다.
export function resolveDateRange(first: string, second: string): [string, string] {
  const start = second < first ? second : first
  const end = second < first ? first : second
  const maxEnd = addDays(start, 6)
  return [start, end > maxEnd ? maxEnd : end]
}
