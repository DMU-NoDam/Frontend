import { describe, expect, it } from 'vitest'
import { placePlan, transport } from '../testing/plan-fixtures'
import { getMapPlansForDay, getTransportEndpoints, routeStyle } from './route-map-data'

describe('map day selection', () => {
  it('선택한 날짜만 orderIndex 순서로 표시하고 원본은 바꾸지 않는다', () => {
    const first = placePlan(1, 10, 20, { startTime: '08:00:00' })
    const second = placePlan(2, 10, 10, { startTime: '12:00:00' })
    const nextDay = placePlan(3, 11, 1, { date: '2026-12-02' })
    const plans = [first, nextDay, second]
    const result = getMapPlansForDay(plans, '2026-12-01')
    expect(result.map((plan) => plan.id)).toEqual([2, 1])
    expect(result[0]).toBe(second)
    expect(plans).toEqual([first, nextDay, second])
  })

  it.each([null, '2026-12-09'])('선택 날짜 %j에 일정이 없으면 빈 지도를 준비한다', (date) => {
    expect(getMapPlansForDay([placePlan(1, 10, 1)], date)).toEqual([])
  })

  it('같은 순번은 입력 순서를 유지한다', () => {
    const plans = [placePlan(9, 10, 1), placePlan(2, 10, 1)]
    expect(getMapPlansForDay(plans, '2026-12-01').map((plan) => plan.id)).toEqual([9, 2])
  })
})

describe('selected transport bounds', () => {
  const from = placePlan(1, 10, 1, { fromTransport: transport(8, 1, 2) })
  const to = placePlan(2, 10, 2)

  it('출발·도착을 배열 위치가 아니라 운송 구간의 장소 ID로 찾는다', () => {
    const result = getTransportEndpoints([to, from], 8)
    expect(result).toEqual({ fromPlan: from, toPlan: to })
    expect(result?.fromPlan).toBe(from)
    expect(result?.toPlan).toBe(to)
  })

  it('선택한 구간이 없거나 아직 로드되지 않았으면 확대 대상을 만들지 않는다', () => {
    expect(getTransportEndpoints([from, to], 99)).toBeNull()
    expect(getTransportEndpoints([], 8)).toBeNull()
  })

  it('삭제된 목적지나 출발지가 있으면 부분 구간을 반환하지 않는다', () => {
    expect(getTransportEndpoints([from], 8)).toBeNull()
    const holder = placePlan(3, 10, 3, { fromTransport: transport(8, 1, 2) })
    expect(getTransportEndpoints([holder, to], 8)).toBeNull()
  })

  it('다음 날짜의 장소를 선택 날짜의 경계에 섞지 않는다', () => {
    const nextDay = { ...to, date: '2026-12-02' }
    const selected = getMapPlansForDay([from, nextDay], '2026-12-01')
    expect(getTransportEndpoints(selected, 8)).toBeNull()
  })

  it('경로 상세가 없어도 알려진 두 장소로 구간을 찾는다', () => {
    expect(from.fromTransport?.routeInfo).toBeNull()
    expect(getTransportEndpoints([from, to], 8)).not.toBeNull()
  })
})

describe('route line appearance', () => {
  it.each(['WALK', 'TRAIN', 'BUS', '', 'constructor', '__proto__', 'toString'])('%s은 유효한 선 스타일을 반환한다', (method) => {
    expect(routeStyle(method)).toEqual({ strokeColor: '#ff5f9a', strokeWeight: 4, strokeOpacity: 0.85 })
  })
})
