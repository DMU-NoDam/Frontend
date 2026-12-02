import type { WeatherForecast } from '../types/tool-types'

export function formatDateLabel(date: string): string {
  const [year, month, day] = date.split('-').map(Number)
  // 'yyyy-MM-dd'를 new Date()에 그대로 넣으면 UTC로 해석돼 요일이 하루 밀릴 수 있다
  return new Date(year, month - 1, day).toLocaleDateString('ko-KR', {
    month: 'long',
    day: 'numeric',
    weekday: 'long',
  })
}

// 일치하는 날짜가 없으면 기존처럼 첫 번째 예보를 사용한다.
export function selectDayWeather(data: WeatherForecast | undefined, date: string | undefined) {
  const day = data?.forecast.find((item) => item.date === date) ?? data?.forecast[0]
  const current = data?.current ?? undefined
  return { day, current }
}
