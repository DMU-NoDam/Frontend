import assert from 'node:assert/strict'
import { after, before, test } from 'node:test'
import { createSourceLoader } from './helpers/source-loader.mjs'

let loader, dates
before(async () => {
  loader = await createSourceLoader()
  dates = await loader.ssrLoadModule('/src/features/trip/lib/trip-date.ts')
})
after(async () => { await loader?.close() })

function freezeToday(t) {
  t.mock.timers.enable({ apis: ['Date'], now: new Date(2026, 10, 30, 12) })
}

test('D-day labels retain today, future and past boundaries', (t) => {
  freezeToday(t)
  assert.equal(dates.getDdayLabel('2026-11-30T09:00:00'), 'D-Day')
  assert.equal(dates.getDdayLabel('2026-12-01T09:00:00'), 'D-1')
  assert.equal(dates.getDdayLabel('2026-11-29T09:00:00'), 'D+1')
})

test('active trips include both start and end day', (t) => {
  freezeToday(t)
  assert.equal(dates.isTripActive('2026-11-30T00:00:00', '2026-11-30T00:00:00'), true)
  assert.equal(dates.isTripActive('2026-12-01T00:00:00', '2026-12-02T00:00:00'), false)
  assert.equal(dates.isTripActive('2026-11-28T00:00:00', '2026-11-29T00:00:00'), false)
  assert.equal(dates.getTripStatusLabel({ startDate: '2026-11-29T00:00:00', endDate: '2026-11-30T00:00:00' }), '여행 중')
})

test('upcoming lists filter, sort and preserve their input', (t) => {
  freezeToday(t)
  const trips = Object.freeze([
    { id: 'later', fixed: true, startDate: '2026-12-03', endDate: '2026-12-04' },
    { id: 'draft', fixed: false, startDate: '2026-12-01', endDate: '2026-12-02' },
    { id: 'past', fixed: true, startDate: '2026-11-01', endDate: '2026-11-02' },
    { id: 'next', fixed: true, startDate: '2026-12-02', endDate: '2026-12-03' },
  ].map(Object.freeze))
  assert.deepEqual(dates.getUpcomingTrips(trips).map((trip) => trip.id), ['draft', 'next', 'later'])
  assert.deepEqual(dates.getUpcomingFixedTrips(trips).map((trip) => trip.id), ['next', 'later'])
  assert.equal(dates.getNextFixedTrip(trips), trips[3])
  assert.deepEqual(trips.map((trip) => trip.id), ['later', 'draft', 'past', 'next'])
  assert.equal(dates.getNextFixedTrip([]), undefined)
})

test('equal start dates retain input order and invalid end dates are excluded', (t) => {
  freezeToday(t)
  const trips = [
    { id: 'a', fixed: true, startDate: '2026-12-01', endDate: '2026-12-02' },
    { id: 'b', fixed: true, startDate: '2026-12-01', endDate: '2026-12-02' },
    { id: 'invalid', fixed: true, startDate: '2026-12-01', endDate: 'invalid' },
  ]
  assert.deepEqual(dates.getUpcomingFixedTrips(trips).map((trip) => trip.id), ['a', 'b'])
})

test('period formatting uses calendar text across year boundaries', () => {
  assert.equal(dates.formatTripPeriod('2026-12-31', '2027-01-02'), '12/31–1/2')
  assert.equal(dates.formatTripPeriod('2026-11-30', '2026-11-30'), '11/30–11/30')
})
