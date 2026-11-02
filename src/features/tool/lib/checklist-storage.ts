import type { ChecklistItem } from '../types/tool-types'

function isRecord(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === 'object' && !Array.isArray(value)
}

function isChecklistItem(value: unknown): value is ChecklistItem {
  return isRecord(value)
    && typeof value.id === 'string' && value.id.length > 0
    && typeof value.label === 'string' && typeof value.checked === 'boolean'
}

// 저장된 state의 데이터만 복원한다. 알 수 없는 필드가 store의 action을 덮어쓰지 않게 한다.
export function restoreChecklistItems(state: unknown): Record<string, ChecklistItem[]> {
  if (!isRecord(state) || !isRecord(state.itemsByTrip)) return {}
  return Object.fromEntries(
    Object.entries(state.itemsByTrip).flatMap(([tripId, items]) => {
      if (!Array.isArray(items)) return []
      const seen = new Set<string>()
      const restored = items.flatMap((item) => {
        if (!isChecklistItem(item) || seen.has(item.id)) return []
        seen.add(item.id)
        return [{ id: item.id, label: item.label, checked: item.checked }]
      })
      return [[tripId, restored]]
    }),
  )
}

export function getStoredChecklist(
  itemsByTrip: Record<string, ChecklistItem[]>,
  tripId: string,
): ChecklistItem[] | undefined {
  return Object.hasOwn(itemsByTrip, tripId) ? itemsByTrip[tripId] : undefined
}
