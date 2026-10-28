import { describe, expect, it } from 'vitest'
import { getCountryMapCenter } from './map-center'

describe('initial country map center', () => {
  it('일본의 초기 중심점은 도쿄다', () => {
    expect(getCountryMapCenter('JP')).toEqual({ lat: 35.6762, lng: 139.6503 })
  })

  it.each([
    ['US', 40.7580, -73.9855], ['FR', 48.8566, 2.3522],
    ['IT', 41.9028, 12.4964], ['ES', 40.4168, -3.7038],
    ['TH', 13.7563, 100.5018], ['VN', 21.0285, 105.8542],
    ['TW', 25.0330, 121.5654], ['GB', 51.5074, -0.1278],
    ['DE', 52.5200, 13.4050], ['AU', -33.8688, 151.2093],
    ['SG', 1.3521, 103.8198],
  ])('%s의 기존 중심 좌표와 위경도 순서를 보존한다', (code, lat, lng) => {
    expect(getCountryMapCenter(code)).toEqual({ lat, lng })
  })

  it.each([undefined, '', 'ZZ', 'jp', 'constructor', 'toString', '__proto__', 'hasOwnProperty'])('등록되지 않은 코드 %j는 기본 중심으로 돌아간다', (code) => {
    expect(getCountryMapCenter(code)).toEqual(getCountryMapCenter('JP'))
  })
})
