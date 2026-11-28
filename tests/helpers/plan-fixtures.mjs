export function transport(overrides = {}) {
  return {
    id: 100, startTime: '09:00:00', endTime: '09:01:00', takeTime: 60,
    totalDistanceMeters: 100, fromPlacePlanId: 1, toPlacePlanId: 2,
    routeInfo: null, ...overrides,
  }
}

export function place(id, overrides = {}) {
  return {
    id, datePlanId: 10, orderIndex: id, date: '2026-11-28',
    startTime: '09:00:00', endTime: '10:00:00', fromTransport: null,
    placeInfo: {
      id, regionId: 1, placeType: 'LANDMARK', googleId: `place-${id}`,
      name: `장소 ${id}`, address: '도쿄', priceType: null, lat: 35, lon: 139,
    },
    ...overrides,
  }
}

export function datePlan(plans, overrides = {}) {
  return { id: 10, date: '2026-11-28', theme: 'FOOD', version: 3, plans, ...overrides }
}

export function deepFreeze(value) {
  if (value && typeof value === 'object') {
    Object.values(value).forEach(deepFreeze)
    Object.freeze(value)
  }
  return value
}
