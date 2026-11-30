import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { RawDatePlan } from '../types/plan-types'

const client = vi.hoisted(() => ({
  get: vi.fn(),
  post: vi.fn(),
  patch: vi.fn(),
}))

vi.mock('@/shared/api/client', () => ({ apiClient: client }))

// 로컬 .env 의 mock 설정과 상관없이 실제 API 경로를 테스트한다
vi.stubEnv('VITE_USE_MOCK_TRIPS', 'false')
const { planApi } = await import('./plan-api')

const rawDatePlan = (id: number, date: string): RawDatePlan => ({
  id,
  date,
  datePlanTheme: 'FOOD',
  version: 3,
  placePlanInfos: [],
})

const signal = new AbortController().signal

beforeEach(() => {
  Object.values(client).forEach((fn) => fn.mockReset())
})

describe('getPlans', () => {
  it('signal 을 넘기고 날짜순으로 매핑한다', async () => {
    client.get.mockResolvedValue({
      data: { message: 'ok', body: [rawDatePlan(2, '2026-12-02'), rawDatePlan(1, '2026-12-01')] },
    })

    const result = await planApi.getPlans('7', signal)

    expect(client.get).toHaveBeenCalledWith('/plan/api/7', { signal })
    expect(result.datePlans.map((p) => p.id)).toEqual([1, 2])
  })
})

describe('getDatePlanVersion', () => {
  it('편집 횟수를 그대로 돌려준다', async () => {
    client.get.mockResolvedValue({ data: { body: 4 } })

    expect(await planApi.getDatePlanVersion(10, signal)).toBe(4)
    expect(client.get).toHaveBeenCalledWith('/plan/api/10/version', { signal })
  })

  it('기록이 없으면(null) 0', async () => {
    client.get.mockResolvedValue({ data: { body: null } })

    expect(await planApi.getDatePlanVersion(10)).toBe(0)
  })
})

describe('getPlacePlanTransport', () => {
  it('앞뒤 구간이 없으면 null 로', async () => {
    client.get.mockResolvedValue({
      data: { body: { placePlanId: 5, previousTransport: null, nextTransport: null } },
    })

    const result = await planApi.getPlacePlanTransport(10, 5, signal)

    expect(client.get).toHaveBeenCalledWith('/plan/api/10/place-plan/5/transport', { signal })
    expect(result).toEqual({ placePlanId: 5, previousTransport: null, nextTransport: null })
  })
})

describe('getTransportPlanDetail', () => {
  it('body 가 없으면 null', async () => {
    client.get.mockResolvedValue({ data: { body: null } })

    expect(await planApi.getTransportPlanDetail(91)).toBeNull()
    expect(client.get).toHaveBeenCalledWith('/plan/api/transport-plan/91', { signal: undefined })
  })
})

describe('confirmTheme', () => {
  it('테마 문자열 하나를 JSON 으로 보낸다', async () => {
    client.patch.mockResolvedValue({ data: { message: 'ok' } })

    await planApi.confirmTheme('7', 'HEALING')

    expect(client.patch).toHaveBeenCalledWith('/trip/api/7/theme', 'HEALING', {
      headers: { 'Content-Type': 'application/json' },
    })
  })
})

describe('recommendPlace', () => {
  it('추천은 60초까지 기다리고 시간 객체를 문자열로 바꾼다', async () => {
    client.post.mockResolvedValue({
      data: {
        body: [
          {
            place: { id: 1 },
            travelDurationSeconds: 600,
            travelDistanceMeters: 800,
            startTime: { hour: 9, minute: 5, second: 0, nano: 0 },
            endTime: { hour: 10, minute: 30, second: 0, nano: 0 },
          },
        ],
      },
    })
    const request = {
      placePlanId: 5,
      placeType: 'RESTAURANT',
      userLat: null,
      userLon: null,
      weather: null,
      time: null,
    } as never

    const [item] = await planApi.recommendPlace(request)

    expect(client.post).toHaveBeenCalledWith('/place/api/recommend', request, { timeout: 60000 })
    expect(item).toMatchObject({ travelDurationSeconds: 600, travelDistanceMeters: 800 })
  })
})

describe('일정 편집 (CAS)', () => {
  const target = { tripId: '7', datePlanId: 10, version: 3 }

  beforeEach(() => {
    client.post.mockResolvedValue({ data: { body: rawDatePlan(10, '2026-12-01') } })
  })

  it('addPlace 는 앞뒤 장소와 함께 version 을 query 로', async () => {
    const result = await planApi.addPlace({
      ...target,
      placeId: 100,
      previousPlacePlanId: 1,
      nextPlacePlanId: null,
    })

    expect(client.post).toHaveBeenCalledWith(
      '/plan/api/10/add-place',
      { placeId: 100, previousPlacePlanId: 1, nextPlacePlanId: null },
      { params: { version: 3 }, timeout: 30000 },
    )
    expect(result.id).toBe(10)
  })

  it('changePlace 는 바꿀 장소만', async () => {
    await planApi.changePlace({ ...target, placePlanId: 5, placeId: 200 })

    expect(client.post).toHaveBeenCalledWith(
      '/plan/api/10/change-place',
      { placePlanId: 5, placeId: 200 },
      { params: { version: 3 }, timeout: 30000 },
    )
  })

  it('movePlace 는 옮길 위치의 앞뒤', async () => {
    await planApi.movePlace({ ...target, placePlanId: 5, previousPlacePlanId: null, nextPlacePlanId: 2 })

    expect(client.post).toHaveBeenCalledWith(
      '/plan/api/10/move-place',
      { placePlanId: 5, previousPlacePlanId: null, nextPlacePlanId: 2 },
      { params: { version: 3 }, timeout: 30000 },
    )
  })

  it('removePlace 는 지울 장소만', async () => {
    await planApi.removePlace({ ...target, placePlanId: 5 })

    expect(client.post).toHaveBeenCalledWith(
      '/plan/api/10/remove-place',
      { placePlanId: 5 },
      { params: { version: 3 }, timeout: 30000 },
    )
  })
})
