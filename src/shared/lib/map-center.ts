import type { LatLngLiteral } from '../hooks/use-google-map'

const COUNTRY_CENTERS: Record<string, LatLngLiteral> = {
  JP: { lat: 35.6762, lng: 139.6503 },
  US: { lat: 40.7580, lng: -73.9855 },
  FR: { lat: 48.8566, lng: 2.3522 },
  IT: { lat: 41.9028, lng: 12.4964 },
  ES: { lat: 40.4168, lng: -3.7038 },
  TH: { lat: 13.7563, lng: 100.5018 },
  VN: { lat: 21.0285, lng: 105.8542 },
  TW: { lat: 25.0330, lng: 121.5654 },
  GB: { lat: 51.5074, lng: -0.1278 },
  DE: { lat: 52.5200, lng: 13.4050 },
  AU: { lat: -33.8688, lng: 151.2093 },
  SG: { lat: 1.3521, lng: 103.8198 },
}

const DEFAULT_CENTER: LatLngLiteral = { lat: 35.6762, lng: 139.6503 }

// 등록되지 않은 국가 코드는 기존 기본 중심점으로 돌아간다.
export function getCountryMapCenter(countryCode?: string): LatLngLiteral {
  const code = countryCode ?? ''
  return Object.hasOwn(COUNTRY_CENTERS, code) ? COUNTRY_CENTERS[code] : DEFAULT_CENTER
}
