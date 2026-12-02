import type { FlightInfo } from '../types/trip-types'

export type FlightSectionField = 'departFlight' | 'arriveFlight'

export function getFlightDisplayText(flight: FlightInfo, field: FlightSectionField): string {
  const airport = field === 'departFlight' ? flight.arrivalAirport : flight.departureAirport
  const time = field === 'departFlight' ? flight.arrivalTime : flight.departureTime
  return `${flight.flightIata} · ${airport} · ${time}`
}

type FlightSectionInput = {
  savedFlight: FlightInfo | undefined
  data: FlightInfo | undefined
  searchedIata: string
  isFetching: boolean
  isError: boolean
}

// 결과와 저장값을 별도 카드로 렌더링하지 않고 하나의 표시 상태로 정한다.
export function getFlightSectionState(input: FlightSectionInput) {
  const displayFlight = input.data ?? input.savedFlight
  const shouldShowInput = !input.searchedIata && !input.savedFlight
  const isPending = input.isFetching || (!displayFlight && !input.isError)
  return { displayFlight, shouldShowInput, isPending }
}
