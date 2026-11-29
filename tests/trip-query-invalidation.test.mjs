import assert from 'node:assert/strict'
import { after, before, test } from 'node:test'
import { QueryClient } from '@tanstack/react-query'
import { createSourceLoader } from './helpers/source-loader.mjs'

let loader, invalidateTripSummary, tripKeys
before(async () => {
  loader = await createSourceLoader()
  ;({ invalidateTripSummary } = await loader.ssrLoadModule('/src/features/trip/query/invalidate-trip-summary.ts'))
  ;({ tripKeys } = await loader.ssrLoadModule('/src/features/trip/query/trip-keys.ts'))
})
after(async () => { await loader?.close() })

test('summary changes invalidate list and selected detail without touching other trip data', (t) => {
  const client = new QueryClient()
  t.after(() => client.clear())
  const affected = [tripKeys.list(), [...tripKeys.list(), 'filtered'], tripKeys.detail('1')]
  const untouched = [tripKeys.detail('2'), tripKeys.plans('1'), tripKeys.members('1'), ['tools', 'memos', '1']]
  for (const key of [...affected, ...untouched]) client.setQueryData(key, { marker: 'cached' })
  assert.equal(invalidateTripSummary(client, '1'), undefined)
  for (const key of affected) assert.equal(client.getQueryState(key).isInvalidated, true)
  for (const key of untouched) assert.equal(client.getQueryState(key).isInvalidated, false)
  for (const key of [...affected, ...untouched]) assert.deepEqual(client.getQueryData(key), { marker: 'cached' })
})

test('invalidating an empty cache does not create entries', (t) => {
  const client = new QueryClient()
  t.after(() => client.clear())
  invalidateTripSummary(client, 'missing')
  assert.equal(client.getQueryCache().getAll().length, 0)
})
