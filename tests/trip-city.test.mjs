import assert from 'node:assert/strict'
import { after, before, test } from 'node:test'
import { createSourceLoader } from './helpers/source-loader.mjs'

let loader
let city, photo, stamp, airport, location
before(async () => {
  loader = await createSourceLoader()
  ;[city, photo, stamp, airport, location] = await Promise.all([
    loader.ssrLoadModule('/src/features/trip/lib/trip-city.ts'),
    loader.ssrLoadModule('/src/features/trip/lib/city-photo.ts'),
    loader.ssrLoadModule('/src/features/trip/lib/city-stamp.ts'),
    loader.ssrLoadModule('/src/features/trip/lib/city-airport.ts'),
    loader.ssrLoadModule('/src/features/tool/lib/trip-location.ts'),
  ])
})
after(async () => { await loader?.close() })

test('first region code takes priority over the trip name', () => {
  const trip = { regionCodes: ['jp-kyoto', 'jp-tokyo'], name: '도쿄 여행' }
  assert.equal(city.findTripCity(trip).id, 'jp-kyoto')
  assert.deepEqual(airport.getTripDestination(trip), { cityName: '교토', airport: 'KIX' })
  assert.equal(stamp.getTripStamp(trip).label, 'KYOTO')
  assert.deepEqual(location.getTripLocation(trip), { cityName: '교토', countryName: '일본', currency: 'JPY' })
})

test('legacy names resolve only at the start of the name', () => {
  assert.equal(city.findCityByTripName('도쿄과 교토').id, 'jp-tokyo')
  assert.equal(city.findCityByTripName('나의 도쿄 여행'), undefined)
  assert.equal(city.findCityByTripName(''), undefined)
  const trip = { regionCodes: [], name: '도쿄 여행' }
  assert.match(photo.getCityPhoto(trip), /jp-tokyo/)
  assert.equal(stamp.getTripStamp(trip).label, 'TOKYO')
})

test('unknown first code falls back to name, not the second city', () => {
  const trip = { regionCodes: ['unknown', 'jp-kyoto'], name: '도쿄 여행' }
  assert.equal(city.findTripCity(trip).id, 'jp-tokyo')
  assert.equal(airport.getTripDestination(trip).airport, 'NRT')
})

test('photos search all codes but do not fall back to names when codes exist', () => {
  assert.match(photo.getCityPhoto({ regionCodes: ['unknown', 'jp-kyoto'], name: '도쿄' }), /jp-kyoto/)
  assert.equal(photo.getCityPhoto({ regionCodes: ['unknown'], name: '도쿄' }), undefined)
})

test('unrecognized custom names retain text and default currency', () => {
  const trip = { regionCodes: [], name: '우리의 휴가' }
  assert.equal(city.findTripCity(trip), undefined)
  assert.equal(airport.getTripDestination(trip), null)
  assert.equal(photo.getCityPhoto(trip), undefined)
  assert.deepEqual(stamp.getTripStamp(trip), { image: undefined, label: trip.name })
  assert.deepEqual(location.getTripLocation(trip), { cityName: trip.name, countryName: null, currency: 'JPY' })
})

test('city without stamp artwork retains its text label', () => {
  assert.deepEqual(stamp.getTripStamp({ regionCodes: ['jp-hiroshima'], name: '여행' }), {
    image: undefined, label: 'HIROSHIMA',
  })
})
