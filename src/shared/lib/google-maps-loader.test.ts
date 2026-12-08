import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

class ScriptStub {
  src = ''
  async = false
  onload: (() => void) | null = null
  onerror: (() => void) | null = null
  remove = vi.fn()
}

let scripts: ScriptStub[]
let appendChild: ReturnType<typeof vi.fn>
let browser: { google?: Window['google']; setInterval: typeof setInterval; clearInterval: typeof clearInterval }

beforeEach(() => {
  vi.resetModules()
  vi.useFakeTimers()
  vi.stubEnv('VITE_GOOGLE_MAPS_API_KEY', 'test-only-key')
  scripts = []
  appendChild = vi.fn()
  browser = { setInterval, clearInterval }
  vi.stubGlobal('window', browser)
  vi.stubGlobal('document', {
    createElement: vi.fn(() => {
      const script = new ScriptStub()
      scripts.push(script)
      return script
    }),
    head: { appendChild },
  })
})

afterEach(() => {
  vi.useRealTimers()
  vi.unstubAllGlobals()
  vi.unstubAllEnvs()
})

function ready() {
  browser.google = { maps: {
    importLibrary: vi.fn().mockResolvedValue({}),
    event: { removeListener: vi.fn(), trigger: vi.fn() },
  } }
}

describe('shared Google Maps script loading', () => {
  it('키가 없으면 스크립트를 생성하지 않고 오류를 반환한다', async () => {
    vi.stubEnv('VITE_GOOGLE_MAPS_API_KEY', '')
    const { loadGoogleMapsScript } = await import('./google-maps-loader')
    await expect(loadGoogleMapsScript()).rejects.toThrow('Missing VITE_GOOGLE_MAPS_API_KEY')
    expect(scripts).toHaveLength(0)
  })

  it('이미 라이브러리가 준비되었으면 DOM을 수정하지 않는다', async () => {
    ready()
    const { loadGoogleMapsScript } = await import('./google-maps-loader')
    await expect(loadGoogleMapsScript()).resolves.toBeUndefined()
    expect(appendChild).not.toHaveBeenCalled()
    expect(vi.getTimerCount()).toBe(0)
  })

  it('여러 소비자가 하나의 진행 중인 요청을 공유한다', async () => {
    const { loadGoogleMapsScript } = await import('./google-maps-loader')
    const first = loadGoogleMapsScript()
    const second = loadGoogleMapsScript()
    expect(second).toBe(first)
    expect(scripts).toHaveLength(1)
    expect(appendChild).toHaveBeenCalledExactlyOnceWith(scripts[0])
    const url = new URL(scripts[0].src)
    expect(url.origin).toBe('https://maps.googleapis.com')
    expect(url.searchParams.get('key')).toBe('test-only-key')
    expect(url.searchParams.get('libraries')).toBe('places')
    expect(scripts[0].async).toBe(true)
    scripts[0].onload?.()
    await first
    expect(vi.getTimerCount()).toBe(0)
    expect(scripts[0].onload).toBeNull()
    expect(scripts[0].onerror).toBeNull()
    await loadGoogleMapsScript()
    expect(scripts).toHaveLength(1)
  })

  it('네트워크 실패 후 다음 호출에서 새 스크립트로 재시도한다', async () => {
    const { loadGoogleMapsScript } = await import('./google-maps-loader')
    const first = loadGoogleMapsScript()
    const failure = expect(first).rejects.toThrow('Failed to load Google Maps script')
    scripts[0].onerror?.()
    await failure
    expect(scripts[0].remove).toHaveBeenCalledOnce()
    expect(vi.getTimerCount()).toBe(0)
    const next = loadGoogleMapsScript()
    expect(next).not.toBe(first)
    expect(scripts).toHaveLength(2)
    scripts[1].onload?.()
    await next
  })

  it('응답이 없으면 15초에 실패하고 뒤늦은 load 이벤트는 무시한다', async () => {
    const { loadGoogleMapsScript } = await import('./google-maps-loader')
    const result = loadGoogleMapsScript()
    const lateLoad = scripts[0].onload
    const failure = expect(result).rejects.toThrow('Google Maps script load timeout')
    await vi.advanceTimersByTimeAsync(15000)
    await failure
    expect(scripts[0].remove).toHaveBeenCalledOnce()
    lateLoad?.()
    const retry = loadGoogleMapsScript()
    expect(scripts).toHaveLength(2)
    scripts[1].onload?.()
    await retry
  })

  it('DOM 삽입 예외도 타이머를 정리하며 재시도를 막지 않는다', async () => {
    const error = new Error('append failed')
    appendChild.mockImplementationOnce(() => { throw error })
    const { loadGoogleMapsScript } = await import('./google-maps-loader')
    await expect(loadGoogleMapsScript()).rejects.toBe(error)
    expect(vi.getTimerCount()).toBe(0)
    const retry = loadGoogleMapsScript()
    scripts[1].onload?.()
    await retry
  })
})

describe('Google Maps readiness polling', () => {
  it('스크립트 이후 importLibrary가 준비되면 폴링을 멈춘다', async () => {
    const { waitForGoogleMaps } = await import('./google-maps-loader')
    const result = waitForGoogleMaps()
    scripts[0].onload?.()
    await vi.advanceTimersByTimeAsync(100)
    ready()
    await vi.advanceTimersByTimeAsync(100)
    await result
    expect(vi.getTimerCount()).toBe(0)
  })

  it('API 준비 제한 시간이 지나면 interval을 정리한다', async () => {
    const { waitForGoogleMaps } = await import('./google-maps-loader')
    const result = waitForGoogleMaps(200)
    const failure = expect(result).rejects.toThrow('Google Maps load timeout')
    scripts[0].onload?.()
    await vi.advanceTimersByTimeAsync(300)
    await failure
    expect(vi.getTimerCount()).toBe(0)
  })
})
