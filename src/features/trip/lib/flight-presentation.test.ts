import { describe, expect, it } from 'vitest'
import type { FlightInfo } from '../types/trip-types'
import { getFlightDisplayText, getFlightSectionState } from './flight-presentation'

const saved: FlightInfo = {
  flightIata: 'KE701', departureAirport: 'ICN', arrivalAirport: 'NRT',
  departureTime: '2026-10-12 09:00', arrivalTime: '2026-10-12 11:00',
}
const latest: FlightInfo = { ...saved, flightIata: 'KE703', arrivalTime: '2026-10-12 14:00' }

describe('여행지 기준 항공편 텍스트', () => {
  it('출국 항공편은 도착 공항과 도착 시간을 보여준다', () => {
    expect(getFlightDisplayText(saved, 'departFlight')).toBe('KE701 · NRT · 2026-10-12 11:00')
  })

  it('귀국 항공편은 출발 공항과 출발 시간을 보여준다', () => {
    expect(getFlightDisplayText(saved, 'arriveFlight')).toBe('KE701 · ICN · 2026-10-12 09:00')
  })

  it('자정을 넘는 항공편의 날짜를 잘라내지 않는다', () => {
    const overnight = { ...saved, departureTime: '2026-10-12 23:00', arrivalTime: '2026-10-13 02:00' }
    expect(getFlightDisplayText(overnight, 'departFlight')).toContain('2026-10-13 02:00')
    expect(getFlightDisplayText(overnight, 'arriveFlight')).toContain('2026-10-12 23:00')
  })
})

describe('조회 상태와 저장된 항공편', () => {
  it('처음 진입한 경우 입력란이 로딩 표시보다 우선한다', () => {
    const state = getFlightSectionState({
      savedFlight: undefined, data: undefined, searchedIata: '', isFetching: false, isError: false,
    })
    expect(state.shouldShowInput).toBe(true)
    expect(state.displayFlight).toBeUndefined()
    expect(state.isPending).toBe(true)
  })

  it('조회 직후 isFetching이 아직 false여도 결과 없는 공백을 로딩 처리한다', () => {
    const state = getFlightSectionState({
      savedFlight: undefined, data: undefined, searchedIata: 'KE701', isFetching: false, isError: false,
    })
    expect(state.shouldShowInput).toBe(false)
    expect(state.isPending).toBe(true)
  })

  it('저장 항공편만 있는 경우 기존 결과 카드를 보여준다', () => {
    const state = getFlightSectionState({
      savedFlight: saved, data: undefined, searchedIata: '', isFetching: false, isError: false,
    })
    expect(state).toEqual({ shouldShowInput: false, isPending: false, displayFlight: saved })
    expect(state.displayFlight).toBe(saved)
  })

  it('조회 성공은 저장 항공편보다 우선하며 원본을 덮어쓰지 않는다', () => {
    const previous = structuredClone(saved)
    const state = getFlightSectionState({
      savedFlight: saved, data: latest, searchedIata: 'KE703', isFetching: false, isError: false,
    })
    expect(state.displayFlight).toBe(latest)
    expect(state.isPending).toBe(false)
    expect(saved).toEqual(previous)
  })

  it('조회 실패와 저장값이 함께 있어도 표시할 결과는 하나다', () => {
    const state = getFlightSectionState({
      savedFlight: saved, data: undefined, searchedIata: 'INVALID', isFetching: false, isError: true,
    })
    expect(state.displayFlight).toBe(saved)
    expect(state.shouldShowInput).toBe(false)
    expect(state.isPending).toBe(false)
  })

  it('조회 실패와 저장값 부재는 무한 로딩이 되지 않는다', () => {
    const state = getFlightSectionState({
      savedFlight: undefined, data: undefined, searchedIata: 'INVALID', isFetching: false, isError: true,
    })
    expect(state.displayFlight).toBeUndefined()
    expect(state.isPending).toBe(false)
    expect(state.shouldShowInput).toBe(false)
  })

  it.each([false, true])('새 조회 중에는 과거 오류 여부(%s)와 관계없이 로딩이다', (isError) => {
    const state = getFlightSectionState({
      savedFlight: saved, data: latest, searchedIata: 'KE703', isFetching: true, isError,
    })
    expect(state.isPending).toBe(true)
    expect(state.displayFlight).toBe(latest)
  })
})
