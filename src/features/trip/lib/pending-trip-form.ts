import { tripFormSchema } from '../types/trip-schema'
import type { TripCreateFormValues } from '../types/trip-types'

export type PendingReadResult =
  | { ok: true; values: Partial<TripCreateFormValues> }
  | { ok: false; hadData: boolean }

export function parsePendingTripForm(raw: string | null): PendingReadResult {
  if (!raw) return { ok: true, values: {} }

  let parsed: unknown
  try {
    parsed = JSON.parse(raw)
  } catch {
    return { ok: false, hadData: true }
  }

  const result = tripFormSchema.safeParse(parsed)
  if (!result.success) return { ok: false, hadData: true }

  return { ok: true, values: result.data }
}

