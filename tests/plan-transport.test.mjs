import assert from 'node:assert/strict'
import { after, before, test } from 'node:test'
import { createSourceLoader } from './helpers/source-loader.mjs'
import { datePlan, deepFreeze, place, transport } from './helpers/plan-fixtures.mjs'

let loader, helpers
const route = { totalDistanceMeters: 100, totalDurationSeconds: 60, steps: [] }
const leg = { datePlanId: 10, datePlanVersion: 3, fromPlacePlanId: 1, toPlacePlanId: 2 }
before(async () => {
  loader = await createSourceLoader()
  helpers = await loader.ssrLoadModule('/src/features/trip/lib/plan-transport.ts')
})
after(async () => { await loader?.close() })

test('pending legs use orderIndex, exclude the last place and completed legs', () => {
  const input = deepFreeze([datePlan([
    place(3), place(1, { startTime: '23:00:00' }), place(2, { fromTransport: transport() }),
  ])])
  assert.deepEqual(helpers.findPendingTransportLegs(input), [leg])
  assert.deepEqual(helpers.findPendingTransportLegs([datePlan([place(1)])]), [])
})

test('late, disconnected or already completed responses leave the cache untouched', () => {
  const input = deepFreeze({ message: 'ok', datePlans: [datePlan([place(1), place(2)])] })
  assert.equal(helpers.applyTransportToPlans(input, { ...leg, datePlanVersion: 2 }, transport()), input)
  assert.equal(helpers.applyTransportToPlans(input, { ...leg, datePlanId: 99 }, transport()), input)
  assert.equal(helpers.applyTransportToPlans(input, leg, transport({ toPlacePlanId: 3 })), input)
  assert.equal(helpers.applyTransportToPlans(input, leg, transport({ fromPlacePlanId: 99 })), input)
  const filled = deepFreeze({ ...input, datePlans: [datePlan([place(1, { fromTransport: transport() }), place(2)])] })
  assert.equal(helpers.applyTransportToPlans(filled, leg, transport()), filled)
})

test('valid transport updates its departure place and preserves unrelated objects', () => {
  const input = deepFreeze({ message: 'ok', datePlans: [datePlan([place(1), place(2)]), datePlan([], { id: 20 })] })
  const received = transport()
  const result = helpers.applyTransportToPlans(input, leg, received)
  assert.equal(result.datePlans[0].plans[0].fromTransport, received)
  assert.equal(result.datePlans[0].plans[1], input.datePlans[0].plans[1])
  assert.equal(result.datePlans[1], input.datePlans[1])
  assert.equal(input.datePlans[0].plans[0].fromTransport, null)
})

test('route detail clones only the affected date and place', () => {
  const input = deepFreeze({ message: 'ok', datePlans: [
    datePlan([place(1, { fromTransport: transport() }), place(2)]),
    datePlan([place(3)], { id: 20 }),
  ] })
  const result = helpers.applyRouteInfoToPlans(input, 100, route)
  assert.notEqual(result, input)
  assert.notEqual(result.datePlans[0], input.datePlans[0])
  assert.equal(result.datePlans[0].plans[0].fromTransport.routeInfo, route)
  assert.equal(result.datePlans[0].plans[1], input.datePlans[0].plans[1])
  assert.equal(result.datePlans[1], input.datePlans[1])
  assert.equal(helpers.applyRouteInfoToPlans(result, 100, { ...route }), result)
  assert.equal(helpers.applyRouteInfoToPlans(input, 999, route), input)
})

test('a changed version or neighboring place changes the polling signature', () => {
  const original = helpers.pendingLegsSignature([leg])
  assert.equal(helpers.pendingLegsSignature([{ ...leg }]), original)
  assert.notEqual(helpers.pendingLegsSignature([{ ...leg, datePlanVersion: 4 }]), original)
  assert.notEqual(helpers.pendingLegsSignature([{ ...leg, toPlacePlanId: 3 }]), original)
  assert.equal(helpers.pendingLegsSignature([]), '')
})
