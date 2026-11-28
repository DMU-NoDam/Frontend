import assert from 'node:assert/strict'
import { after, before, test } from 'node:test'
import { createSourceLoader } from './helpers/source-loader.mjs'
import { datePlan, deepFreeze, place, transport } from './helpers/plan-fixtures.mjs'

let loader, mapper
before(async () => {
  loader = await createSourceLoader()
  mapper = await loader.ssrLoadModule('/src/features/trip/api/plan-mapper.ts')
})
after(async () => { await loader?.close() })

test('theme cards omit empty themes and retain presentation order', () => {
  const cards = mapper.mapPlanListToThemeCards([
    datePlan([place(1)], { theme: 'ACTIVITY' }),
    datePlan([], { theme: 'HEALING' }),
    datePlan([place(2)], { theme: 'FOOD' }),
    datePlan([place(3)], { theme: 'LANDMARK' }),
  ])
  assert.deepEqual(cards.map((card) => card.theme), ['FOOD', 'LANDMARK', 'ACTIVITY'])
  assert.equal(cards[0].title, '미식 집중 코스')
  assert.deepEqual(mapper.mapPlanListToThemeCards([]), [])
})

test('metrics sum seconds before rounding and count unique travel days', () => {
  const input = deepFreeze([
    datePlan([place(3, { date: '2026-11-29', fromTransport: transport({ takeTime: 20, totalDistanceMeters: 250 }) })], { date: '2026-11-29' }),
    datePlan([place(1, { fromTransport: transport({ takeTime: 20, totalDistanceMeters: 150 }) }), place(2)]),
  ])
  const [card] = mapper.mapPlanListToThemeCards(input)
  assert.deepEqual(card.plans.map((plan) => plan.id), [1, 2, 3])
  assert.equal(card.dayCount, 2)
  assert.equal(card.nightCount, 1)
  assert.equal(card.scheduleCount, 3)
  assert.equal(card.totalMoveMinutes, 1)
  assert.equal(card.totalDistanceMeters, 400)
  assert.equal(input[0].date, '2026-11-29')
})

test('a day without transport has zero totals and zero nights', () => {
  const [card] = mapper.mapPlanListToThemeCards([datePlan([place(1), place(2)])])
  assert.equal(card.dayCount, 1)
  assert.equal(card.nightCount, 0)
  assert.equal(card.totalMoveMinutes, 0)
  assert.equal(card.totalDistanceMeters, 0)
})
