import type { PolylineOptions } from '@/shared/hooks/use-google-map'
import type { PlacePlan } from '../types/plan-types'
import { sortPlansByOrder } from './plan-order'

const ROUTE_STYLE: Record<string, Pick<PolylineOptions, 'strokeColor' | 'strokeOpacity' | 'strokeWeight'>> = {
  WALK:  { strokeColor: '#ff5f9a', strokeWeight: 4, strokeOpacity: 0.85 },
  TRAIN: { strokeColor: '#ff5f9a', strokeWeight: 4, strokeOpacity: 0.85 },
}
const DEFAULT_ROUTE_STYLE = { strokeColor: '#ff5f9a', strokeWeight: 4, strokeOpacity: 0.85 }

export function routeStyle(method: string): Pick<PolylineOptions, 'strokeColor' | 'strokeOpacity' | 'strokeWeight'> {
  return Object.hasOwn(ROUTE_STYLE, method) ? ROUTE_STYLE[method] : DEFAULT_ROUTE_STYLE
}

export function getMapPlansForDay(plans: PlacePlan[], selectedDate: string | null): PlacePlan[] {
  return sortPlansByOrder(plans.filter((plan) => plan.date === selectedDate))
}

export function getTransportEndpoints(plansForDay: PlacePlan[], transportId: number) {
  const target = plansForDay.find((plan) => plan.fromTransport?.id === transportId)
  if (!target?.fromTransport) return null
  const fromPlan = plansForDay.find((plan) => plan.id === target.fromTransport!.fromPlacePlanId)
  const toPlan = plansForDay.find((plan) => plan.id === target.fromTransport!.toPlacePlanId)
  return fromPlan && toPlan ? { fromPlan, toPlan } : null
}
