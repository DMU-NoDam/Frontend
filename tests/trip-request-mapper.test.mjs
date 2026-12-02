import assert from 'node:assert/strict'
import { after, before, test } from 'node:test'
import { createSourceLoader } from './helpers/source-loader.mjs'

let loader, mapper, summary
before(async () => {
  loader = await createSourceLoader()
  mapper = await loader.ssrLoadModule('/src/features/trip/api/trip-mapper.ts')
  summary = await loader.ssrLoadModule('/src/features/trip/api/trip-summary-mapper.ts')
})
after(async () => { await loader?.close() })

function form(overrides = {}) {
  return {
    uuid: 'request-1', country: 'JP', region: ['jp-tokyo'], personCount: 2,
    startDate: '2026-12-01', endDate: '2026-12-03', selectedPlace: [{ id: 'place-1' }],
    hotel: [], ...overrides,
  }
}

test('trip names use selected city order and retain unknown identifiers', () => {
  assert.equal(mapper.buildTripName(['jp-tokyo'], 'JP'), '도쿄')
  assert.equal(mapper.buildTripName(['jp-kyoto', 'jp-tokyo', 'jp-osaka'], 'JP'), '교토과 도쿄')
  assert.equal(mapper.buildTripName(['custom'], 'UNKNOWN'), 'custom')
})

test('request defaults and optional fields match the existing API payload', () => {
  const result = mapper.mapFormToRequest(form())
  assert.deepEqual(result.trip, {
    name: '도쿄', uuid: 'request-1', personCount: 2, scheduleType: 'NORMAL', priceType: 'NORMAL',
    startDate: '2026-12-01', endDate: '2026-12-03',
  })
  assert.deepEqual(result.selectedPlace, ['place-1'])
  assert.deepEqual(result.region, ['jp-tokyo'])
  assert.equal(Object.hasOwn(result, 'hotel'), false)
  assert.equal(Object.hasOwn(JSON.parse(JSON.stringify(result)), 'departFlight'), false)
  assert.equal(Object.hasOwn(JSON.parse(JSON.stringify(result)), 'arriveFlight'), false)
})

test('outbound uses arrival airport/time and return uses departure airport/time', () => {
  const flight = {
    departureAirport: 'ICN', departureTime: '2026-12-01 09:00',
    arrivalAirport: 'NRT', arrivalTime: '2026-12-01 11:00',
  }
  const result = mapper.mapFormToRequest(form({
    departFlight: flight, arriveFlight: flight, hotel: [{ id: 'hotel-1' }, { id: 'hotel-2' }],
    scheduleType: 'TIGHT', priceType: 'LUXURY',
  }))
  assert.deepEqual(result.departFlight, { airport: 'NRT', time: '2026-12-01 11:00' })
  assert.deepEqual(result.arriveFlight, { airport: 'ICN', time: '2026-12-01 09:00' })
  assert.equal(result.hotel, 'hotel-1')
  assert.equal(result.trip.scheduleType, 'TIGHT')
  assert.equal(result.trip.priceType, 'LUXURY')
})

test('summary normalizes numeric IDs and legacy missing regions without mutating input', () => {
  const raw = Object.freeze({ id: 42, name: '도쿄' })
  assert.deepEqual(summary.mapTripSummary(raw), { id: '42', name: '도쿄', regionCodes: [] })
  assert.equal(raw.id, 42)
  assert.equal(Object.hasOwn(raw, 'regionCodes'), false)
  const regions = ['jp-tokyo']
  assert.equal(summary.mapTripSummary({ ...raw, regionCodes: regions }).regionCodes, regions)
})
