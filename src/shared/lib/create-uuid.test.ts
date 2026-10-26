import { afterEach, describe, expect, it, vi } from 'vitest'
import { createUuid } from './create-uuid'

afterEach(() => {
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
})

describe('trip creation identifiers', () => {
  it('지원 브라우저에서는 플랫폼 UUID를 그대로 사용한다', () => {
    const expected = '41ca4900-80a1-4ccd-8b62-f32106444e37'
    const randomUUID = vi.fn().mockReturnValue(expected)
    vi.stubGlobal('crypto', { randomUUID })
    const fallback = vi.spyOn(Math, 'random')
    expect(createUuid()).toBe(expected)
    expect(randomUUID).toHaveBeenCalledOnce()
    expect(fallback).not.toHaveBeenCalled()
  })

  it.each([undefined, {}])('crypto 지원이 부족한 환경 %j에서도 v4 모양의 식별자를 만든다', (crypto) => {
    vi.stubGlobal('crypto', crypto)
    vi.spyOn(Math, 'random').mockReturnValue(0)
    expect(createUuid()).toBe('00000000-0000-4000-8000-000000000000')
  })

  it.each([0, 0.25, 0.5, 0.75, 0.999999])('난수 %f에서도 버전·variant 비트를 유지한다', (random) => {
    vi.stubGlobal('crypto', undefined)
    vi.spyOn(Math, 'random').mockReturnValue(random)
    expect(createUuid()).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/)
  })

  it('생성한 값을 캐시하지 않아 재시도용 새 식별자를 만들 수 있다', () => {
    vi.stubGlobal('crypto', undefined)
    const random = vi.spyOn(Math, 'random').mockReturnValue(0)
    const first = createUuid()
    random.mockReturnValue(0.5)
    expect(createUuid()).not.toBe(first)
  })
})
