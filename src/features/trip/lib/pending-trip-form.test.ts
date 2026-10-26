import { describe, expect, it } from 'vitest'
import { parsePendingTripForm } from './pending-trip-form'

const valid = {
  uuid: 'd69f6a70-b7c6-4f2a-8e43-d029c6cd8b82',
  country: 'JP',
  region: ['jp-osaka', 'jp-kyoto'],
  startDate: '2026-10-26',
  endDate: '2026-10-29',
  personCount: 2,
  hotel: [{ id: 'hotel-1', name: '숙소', location: { lat: 34.7, lng: 135.5 } }],
  selectedPlace: [{ id: 'place-1', name: '관광지' }],
}

describe('pending trip form restoration', () => {
  it.each([null, ''])('저장값 %j는 처음 작성하는 빈 폼이다', (raw) => {
    expect(parsePendingTripForm(raw)).toEqual({ ok: true, values: {} })
  })

  it.each(['{', 'undefined', ' ', '{"country":JP}', '[1,]'])('깨진 JSON %j는 복원 실패로 표시한다', (raw) => {
    expect(parsePendingTripForm(raw)).toEqual({ ok: false, hadData: true })
  })

  it.each(['null', 'true', '12', '"text"', '[]', '{}'])('폼이 아닌 JSON %s은 복원하지 않는다', (raw) => {
    expect(parsePendingTripForm(raw)).toEqual({ ok: false, hadData: true })
  })

  it('로그인 전의 UUID와 도시 순서, 선택 장소를 보존한다', () => {
    expect(parsePendingTripForm(JSON.stringify(valid))).toEqual({ ok: true, values: valid })
  })

  it('항공편과 선택 옵션을 빠뜨리지 않고 복원한다', () => {
    const flight = {
      flightIata: 'KE721', departureAirport: 'ICN', arrivalAirport: 'KIX',
      departureTime: '2026-10-26 09:00', arrivalTime: '2026-10-26 11:00',
    }
    const values = { ...valid, departFlight: flight, scheduleType: 'LOOSE', priceType: 'LUXURY' }
    expect(parsePendingTripForm(JSON.stringify(values))).toEqual({ ok: true, values })
  })

  it.each([
    { uuid: 'short' }, { country: '' }, { region: [] },
    { personCount: '2' }, { personCount: 7 }, { endDate: '2026-10-25' },
    { hotel: null }, { selectedPlace: [{ id: 'id' }] },
    { departFlight: { flightIata: 'KE721' } },
  ])('손상된 필드 %j가 있으면 폼 전체를 복원하지 않는다', (override) => {
    expect(parsePendingTripForm(JSON.stringify({ ...valid, ...override })))
      .toEqual({ ok: false, hadData: true })
  })

  it('지원하지 않는 저장 필드는 폼 값에 흘려보내지 않는다', () => {
    const raw = JSON.stringify({ ...valid, accessToken: 'unused-test-value', step: 999 })
    expect(parsePendingTripForm(raw)).toEqual({ ok: true, values: valid })
  })

  it('반환한 폼을 편집해도 같은 저장값을 다시 읽은 결과는 달라지지 않는다', () => {
    const raw = JSON.stringify(valid)
    const first = parsePendingTripForm(raw)
    if (!first.ok) throw new Error('fixture must be valid')
    first.values.region?.reverse()
    first.values.hotel?.push({ id: 'new', name: '새 숙소' })
    expect(parsePendingTripForm(raw)).toEqual({ ok: true, values: valid })
  })
})
