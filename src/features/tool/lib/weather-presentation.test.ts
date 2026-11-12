import { describe, expect, it } from 'vitest'
import type { CurrentWeather, DailyWeather, WeatherForecast } from '../types/tool-types'
import { formatDateLabel, selectDayWeather } from './weather-presentation'

function day(date: string, weatherCode = 0): DailyWeather {
  return { date, weatherCode, maxTemperature: 20, minTemperature: 10, sourceType: 'FORECAST' }
}

function forecast(days: DailyWeather[], current?: CurrentWeather | null): WeatherForecast {
  return { cityName: '도쿄', forecast: days, current, message: 'success' }
}

describe('조회 날짜의 예보 선택', () => {
  it('중간 날짜도 정확히 일치하는 예보를 반환한다', () => {
    const days = [day('2026-10-12', 1), day('2026-10-13', 3), day('2026-10-14', 61)]
    expect(selectDayWeather(forecast(days), '2026-10-13').day).toBe(days[1])
  })

  it.each([undefined, '', '2026-10-11', '2026-10-15'])('날짜 %j가 없으면 첫 예보를 사용한다', (date) => {
    const days = [day('2026-10-12'), day('2026-10-13')]
    expect(selectDayWeather(forecast(days), date).day).toBe(days[0])
  })

  it('중복 날짜는 첫 번째 일치 값을 유지한다', () => {
    const first = day('2026-10-12', 0)
    const duplicate = day('2026-10-12', 61)
    expect(selectDayWeather(forecast([first, duplicate]), '2026-10-12').day).toBe(first)
  })

  it('날짜 선택이 배열 정렬이나 원본 변경을 하지 않는다', () => {
    const days = [day('2026-10-14'), day('2026-10-12')]
    const input = forecast(days)
    const before = structuredClone(input)
    expect(selectDayWeather(input, '2026-10-13').day).toBe(days[0])
    expect(input).toEqual(before)
  })

  it('응답이 아직 없거나 예보가 비면 day는 undefined다', () => {
    expect(selectDayWeather(undefined, '2026-10-12')).toEqual({ day: undefined, current: undefined })
    expect(selectDayWeather(forecast([]), '2026-10-12').day).toBeUndefined()
  })

  it('기후 정보도 예보와 같은 날짜 선택 규칙을 사용한다', () => {
    const climate: DailyWeather = { ...day('2027-01-01'), sourceType: 'CLIMATE' }
    expect(selectDayWeather(forecast([climate]), '2027-01-01').day).toBe(climate)
  })
})

describe('현재 날씨의 선택', () => {
  it('빈 하루 예보에서도 현재 날씨는 유지한다', () => {
    const current = { temperature: 0, weatherCode: 0 }
    const result = selectDayWeather(forecast([], current), '2026-10-12')
    expect(result.day).toBeUndefined()
    expect(result.current).toBe(current)
  })

  it('최고기온을 현재 기온으로 대체하지 않는다', () => {
    const input = forecast([day('2026-10-12')], null)
    expect(selectDayWeather(input, '2026-10-12').current).toBeUndefined()
  })

  it('음수 기온과 맑음 코드 0을 그대로 보존한다', () => {
    const current = { temperature: -5.4, weatherCode: 0 }
    expect(selectDayWeather(forecast([day('2026-10-12', 61)], current), '2026-10-12').current).toEqual(current)
  })
})

describe('한국어 날짜 표시', () => {
  it.each([
    ['2026-10-12', '10월 12일 월요일'],
    ['2026-10-19', '10월 19일 월요일'],
    ['2026-01-01', '1월 1일 목요일'],
    ['2026-12-31', '12월 31일 목요일'],
    ['2028-02-29', '2월 29일 화요일'],
  ])('%s는 로컬 달력 요일을 사용한다', (date, expected) => {
    expect(formatDateLabel(date)).toBe(expected)
  })
})
