import { CITIES_BY_COUNTRY } from '../data/cities'
import type { City } from '../data/cities'
import type { TripSummary } from '../types/trip-types'

const ALL_CITIES = Object.values(CITIES_BY_COUNTRY).flat()
const CITIES_BY_NAME_LENGTH = [...ALL_CITIES].sort((a, b) => b.name.length - a.name.length)

// 옛 여행 이름에 여러 도시명이 포함되어도 가장 긴 접두어를 우선한다.
export function findCityByTripName(name: string): City | undefined {
  return CITIES_BY_NAME_LENGTH.find((city) => name.startsWith(city.name))
}

// 첫 도시 코드가 없거나 알려지지 않은 코드이면 이름으로 복구한다.
export function findTripCity(trip: Pick<TripSummary, 'regionCodes' | 'name'>): City | undefined {
  return ALL_CITIES.find((city) => city.id === trip.regionCodes[0]) ?? findCityByTripName(trip.name)
}
