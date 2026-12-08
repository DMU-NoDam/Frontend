// 날짜 입력은 시각/시간대를 포함하지 않는 YYYY-MM-DD 형식이다.
// Date의 자동 월말 보정(2월 30일 → 3월)을 유효한 입력으로 취급하지 않는다.
export function isCalendarDate(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false
  const [year, month, day] = value.split('-').map(Number)
  const date = new Date(0)
  date.setUTCFullYear(year, month - 1, day)
  return date.getUTCFullYear() === year
    && date.getUTCMonth() === month - 1
    && date.getUTCDate() === day
}
