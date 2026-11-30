import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { TripSummaryApiItem } from '../types/trip-types'

const client = vi.hoisted(() => ({
  get: vi.fn(),
  post: vi.fn(),
  put: vi.fn(),
  patch: vi.fn(),
  delete: vi.fn(),
}))

vi.mock('@/shared/api/client', () => ({ apiClient: client }))

// 로컬 .env 의 mock 설정과 상관없이 실제 API 경로를 테스트한다
vi.stubEnv('VITE_USE_MOCK_TRIP', 'false')
vi.stubEnv('VITE_USE_MOCK_TRIPS', 'false')
const { tripApi } = await import('./trip-api')

const summary = (overrides: Partial<TripSummaryApiItem> = {}): TripSummaryApiItem => ({
  id: 7,
  name: '도쿄 여행',
  personCount: 2,
  scheduleType: 'NORMAL',
  tripThemeType: null,
  priceType: 'NORMAL',
  startDate: '2026-12-01',
  endDate: '2026-12-03',
  fixed: false,
  ...overrides,
})

beforeEach(() => {
  Object.values(client).forEach((fn) => fn.mockReset())
})

describe('getTrips', () => {
  it('id 는 문자열로, regionCodes 가 없으면 빈 배열로', async () => {
    client.get.mockResolvedValue({
      data: { body: [summary(), summary({ id: 8, regionCodes: ['jp-tokyo'] })] },
    })

    const trips = await tripApi.getTrips()

    expect(client.get).toHaveBeenCalledWith('/trip/api')
    expect(trips.map((t) => [t.id, t.regionCodes])).toEqual([
      ['7', []],
      ['8', ['jp-tokyo']],
    ])
  })
})

describe('createTrip', () => {
  it('생성 요청은 30초까지 기다린다', async () => {
    client.post.mockResolvedValue({ data: { body: 1 } })
    const request = { name: '여행' } as never

    await tripApi.createTrip(request)

    expect(client.post).toHaveBeenCalledWith('/trip/api', request, { timeout: 30000 })
  })
})

describe('일정 생성 단계', () => {
  it.each([
    ['generateDatePlans', 'date-plans'],
    ['generatePlacePlans', 'place-plans'],
    ['generateTransportPlans', 'transport-plans'],
  ] as const)('%s 는 /%s 로 5분까지 기다린다', async (method, path) => {
    client.post.mockResolvedValue({ data: { code: '0000' } })

    await tripApi[method]('7')

    expect(client.post).toHaveBeenCalledWith(`/trip/api/7/${path}`, null, { timeout: 300000 })
  })

  it('정상 응답이면 done', async () => {
    client.post.mockResolvedValue({ data: { code: '0000', message: 'ok' } })

    expect(await tripApi.generateDatePlans('7')).toBe('done')
  })

  it('ALREADY_PROCESSING(0006) 응답이면 locked', async () => {
    // 백엔드 락은 status 202 로 와서 axios 는 성공으로 넘긴다
    client.post.mockResolvedValue({ data: { code: '0006', message: 'already processing' } })

    expect(await tripApi.generatePlacePlans('7')).toBe('locked')
  })

  it('body 가 비어 있어도 done', async () => {
    client.post.mockResolvedValue({ data: '' })

    expect(await tripApi.generateTransportPlans('7')).toBe('done')
  })

  it('code 가 숫자 6 이면 locked 가 아니다', async () => {
    client.post.mockResolvedValue({ data: { code: 6 } })

    expect(await tripApi.generateDatePlans('7')).toBe('done')
  })
})

describe('여행 수정 · 삭제', () => {
  it('확정 여부는 JSON boolean 하나로 보낸다', async () => {
    client.patch.mockResolvedValue({})

    await tripApi.updateTripFixed('7', true)

    expect(client.patch).toHaveBeenCalledWith('/trip/api/7/fixed', true, {
      headers: { 'Content-Type': 'application/json' },
    })
  })

  it('updateTrip 은 PUT', async () => {
    client.put.mockResolvedValue({})
    const request = { name: '새 이름' } as never

    await tripApi.updateTrip('7', request)

    expect(client.put).toHaveBeenCalledWith('/trip/api/7', request)
  })

  it('deleteTrip 은 DELETE', async () => {
    client.delete.mockResolvedValue({})

    await tripApi.deleteTrip('7')

    expect(client.delete).toHaveBeenCalledWith('/trip/api/7')
  })
})
