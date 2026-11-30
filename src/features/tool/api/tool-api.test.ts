import { beforeEach, describe, expect, it, vi } from 'vitest'

const client = vi.hoisted(() => ({
  get: vi.fn(),
  post: vi.fn(),
  put: vi.fn(),
  delete: vi.fn(),
}))

vi.mock('@/shared/api/client', () => ({ apiClient: client }))

// 로컬 .env 의 mock 설정과 상관없이 실제 API 경로를 테스트한다
vi.stubEnv('VITE_USE_MOCK_TRIPS', 'false')
const { exchangeApi } = await import('./exchange-api')
const { weatherApi } = await import('./weather-api')
const { memoApi } = await import('./memo-api')

beforeEach(() => {
  Object.values(client).forEach((fn) => fn.mockReset())
})

describe('exchangeApi.getLatestRate', () => {
  it('백엔드가 받아온 시각을 fetchedAt 으로', async () => {
    client.get.mockResolvedValue({
      data: { body: { base: 'KRW', target: 'JPY', rate: 0.107, updatedAt: 1764556800000 } },
    })

    const rate = await exchangeApi.getLatestRate('KRW', 'JPY')

    expect(client.get).toHaveBeenCalledWith('/exchange/public/rate', {
      params: { base: 'KRW', target: 'JPY' },
    })
    expect(rate).toEqual({ base: 'KRW', target: 'JPY', rate: 0.107, fetchedAt: 1764556800000 })
  })

  it('통화 코드는 요청한 값을 쓴다', async () => {
    client.get.mockResolvedValue({
      data: { body: { base: 'krw', target: 'jpy', rate: 0.1, updatedAt: 0 } },
    })

    const rate = await exchangeApi.getLatestRate('KRW', 'JPY')

    expect(rate).toMatchObject({ base: 'KRW', target: 'JPY' })
  })
})

describe('weatherApi.getWeather', () => {
  it('하루치만 시작일 = 종료일로 조회한다', async () => {
    const forecast = { cityName: 'Tokyo', days: [] }
    client.get.mockResolvedValue({ data: { body: forecast } })

    expect(await weatherApi.getWeather('Tokyo', '2026-12-01')).toBe(forecast)
    expect(client.get).toHaveBeenCalledWith('/weather/public/forecast', {
      params: { cityName: 'Tokyo', startDate: '2026-12-01', endDate: '2026-12-01' },
    })
  })
})

describe('memoApi', () => {
  const memo = { id: 3, title: '환전', content: '공항에서', icon: 'wallet' }
  const request = { title: '환전', content: '공항에서', icon: 'wallet' } as never

  it('목록은 여행 id 로', async () => {
    client.get.mockResolvedValue({ data: { body: [memo] } })

    expect(await memoApi.getMemos('7')).toEqual([memo])
    expect(client.get).toHaveBeenCalledWith('/memo/api/7')
  })

  it('생성은 여행 id 로 POST', async () => {
    client.post.mockResolvedValue({ data: { body: memo } })

    expect(await memoApi.createMemo('7', request)).toBe(memo)
    expect(client.post).toHaveBeenCalledWith('/memo/api/7', request)
  })

  it('수정은 메모 id 로 PUT', async () => {
    client.put.mockResolvedValue({ data: { body: memo } })

    expect(await memoApi.updateMemo(3, request)).toBe(memo)
    expect(client.put).toHaveBeenCalledWith('/memo/api/3', request)
  })

  it('삭제는 메모 id 로 DELETE', async () => {
    client.delete.mockResolvedValue({})

    await memoApi.deleteMemo(3)

    expect(client.delete).toHaveBeenCalledWith('/memo/api/3')
  })
})
