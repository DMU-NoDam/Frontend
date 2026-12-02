import assert from 'node:assert/strict'
import { after, before, test } from 'node:test'
import { createSourceLoader } from './helpers/source-loader.mjs'
import { datePlan, deepFreeze, place } from './helpers/plan-fixtures.mjs'

let loader, targets
before(async () => {
  loader = await createSourceLoader()
  targets = await loader.ssrLoadModule('/src/features/trip/lib/plan-target.ts')
})
after(async () => { await loader?.close() })

test('edit target uses cached version, including zero, and rejects missing dates', () => {
  assert.deepEqual(targets.findEditTarget([datePlan([])], 10), { datePlanId: 10, version: 3 })
  assert.deepEqual(targets.findEditTarget([datePlan([], { version: 0 })], 10), { datePlanId: 10, version: 0 })
  assert.equal(targets.findEditTarget(undefined, 10), null)
  assert.equal(targets.findEditTarget([datePlan([])], 99), null)
})

test('insert position follows orderIndex even when times and input order disagree', () => {
  const first = place(1, { startTime: '20:00:00' })
  const second = place(2, { startTime: '09:00:00' })
  const third = place(3, { startTime: '08:00:00' })
  const dates = deepFreeze([datePlan([third, first, second])])
  assert.deepEqual(targets.findInsertPositionAfter(dates, first), { previousPlacePlanId: 1, nextPlacePlanId: 2 })
  assert.deepEqual(targets.findInsertPositionAfter(dates, second), { previousPlacePlanId: 2, nextPlacePlanId: 3 })
  assert.deepEqual(targets.findInsertPositionAfter(dates, third), { previousPlacePlanId: 3, nextPlacePlanId: null })
  assert.deepEqual(dates[0].plans.map((plan) => plan.id), [3, 1, 2])
})

test('missing dates and removed places cannot produce an insertion request', () => {
  assert.equal(targets.findInsertPositionAfter(undefined, place(1)), null)
  assert.equal(targets.findInsertPositionAfter([datePlan([])], place(1)), null)
  assert.equal(targets.findInsertPositionAfter([datePlan([place(1)], { id: 99 })], place(1)), null)
})
