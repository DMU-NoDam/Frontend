import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { withTimeout } from './with-timeout'

function deferred<T>() {
  let resolve!: (value: T) => void
  let reject!: (error: unknown) => void
  const promise = new Promise<T>((yes, no) => { resolve = yes; reject = no })
  return { promise, resolve, reject }
}

beforeEach(() => vi.useFakeTimers())
afterEach(() => vi.useRealTimers())

describe('bounded asynchronous operation', () => {
  it('성공한 결과의 참조를 유지하고 남은 타이머를 지운다', async () => {
    const value = { library: 'maps' }
    await expect(withTimeout(Promise.resolve(value), 15000, 'timeout')).resolves.toBe(value)
    expect(vi.getTimerCount()).toBe(0)
  })

  it('원래 실패 이유를 바꾸지 않고 타이머를 지운다', async () => {
    const error = new Error('import failed')
    await expect(withTimeout(Promise.reject(error), 15000, 'timeout')).rejects.toBe(error)
    expect(vi.getTimerCount()).toBe(0)
  })

  it('경계 직전에는 대기하고 정확한 제한 시간에 실패한다', async () => {
    const task = deferred<string>()
    const settled = vi.fn()
    const result = withTimeout(task.promise, 15000, 'Maps library load timeout (15s)')
    void result.then(settled, settled)
    const failure = expect(result).rejects.toThrow('Maps library load timeout (15s)')
    await vi.advanceTimersByTimeAsync(14999)
    expect(settled).not.toHaveBeenCalled()
    await vi.advanceTimersByTimeAsync(1)
    await failure
    expect(vi.getTimerCount()).toBe(0)
  })

  it('시간 초과 뒤 원래 작업이 성공해도 이미 확정된 오류를 바꾸지 않는다', async () => {
    const task = deferred<string>()
    const result = withTimeout(task.promise, 100, 'late')
    const failure = expect(result).rejects.toThrow('late')
    await vi.advanceTimersByTimeAsync(100)
    await failure
    task.resolve('late success')
    await expect(result).rejects.toThrow('late')
    expect(vi.getTimerCount()).toBe(0)
  })

  it('시간 초과 뒤 작업 실패도 처리해 미처리 rejection을 만들지 않는다', async () => {
    const task = deferred<string>()
    const result = withTimeout(task.promise, 100, 'timeout')
    const failure = expect(result).rejects.toThrow('timeout')
    await vi.advanceTimersByTimeAsync(100)
    await failure
    task.reject(new Error('late failure'))
    await expect(result).rejects.toThrow('timeout')
  })

  it('동시 작업 중 하나가 완료되어도 다른 작업의 제한 시간은 유지한다', async () => {
    const one = deferred<string>()
    const two = deferred<string>()
    const first = withTimeout(one.promise, 100, 'one')
    const second = withTimeout(two.promise, 200, 'two')
    const failure = expect(second).rejects.toThrow('two')
    one.resolve('done')
    await expect(first).resolves.toBe('done')
    expect(vi.getTimerCount()).toBe(1)
    await vi.advanceTimersByTimeAsync(200)
    await failure
  })

  it('이미 완료된 작업은 0ms 제한에서도 결과를 전달한다', async () => {
    await expect(withTimeout(Promise.resolve(0), 0, 'timeout')).resolves.toBe(0)
    expect(vi.getTimerCount()).toBe(0)
  })
})
