import { describe, expect, it, vi } from 'vitest'

const client = vi.hoisted(() => ({ get: vi.fn() }))

vi.mock('@/shared/api/client', () => ({ apiClient: client }))

// 로컬 .env 의 mock 설정과 상관없이 실제 API 경로를 테스트한다
vi.stubEnv('VITE_USE_MOCK_TRIP', 'false')
const { flightApi } = await import('./flight-api')

describe('getFlightByIata', () => {
  it('편명은 경로에, 날짜는 query 로', async () => {
    const flight = {
      flightIata: 'KE703',
      departureAirport: 'ICN',
      arrivalAirport: 'NRT',
      departureTime: '2026-12-01 09:00',
      arrivalTime: '2026-12-01 11:20',
    }
    client.get.mockResolvedValue({ data: { body: flight } })

    expect(await flightApi.getFlightByIata('KE703', '2026-12-01')).toBe(flight)
    expect(client.get).toHaveBeenCalledWith('/flight/public/KE703', {
      params: { date: '2026-12-01' },
    })
  })
})
