import { describe, expect, it } from 'vitest'
import {
  PIPELINE_TIMEOUT_MS,
  pipelineTimeoutDelay,
  resolveCreationStatus,
  stepFor,
} from './trip-pipeline'

describe('stepFor', () => {
  it('planStatus 가 없으면 date-plans 부터', () => {
    expect(stepFor(null)).toMatchObject({ name: 'date-plans', to: 'CREATED' })
  })

  it('CREATED 다음은 place-plans', () => {
    expect(stepFor('CREATED')).toMatchObject({ name: 'place-plans', to: 'AI_PLANNED' })
  })

  it('AI 일정 생성이 멈춘 FIXED_PLANNED 도 place-plans 를 다시 호출', () => {
    expect(stepFor('FIXED_PLANNED')).toMatchObject({ name: 'place-plans', to: 'AI_PLANNED' })
  })

  it('AI_PLANNED 다음은 transport-plans', () => {
    expect(stepFor('AI_PLANNED')).toMatchObject({
      name: 'transport-plans',
      to: 'TRANSPORT_PLANNED',
    })
  })

  it('TRANSPORT_PLANNED 와 EDIT 는 남은 단계가 없다', () => {
    expect(stepFor('TRANSPORT_PLANNED')).toBeNull()
    expect(stepFor('EDIT')).toBeNull()
  })

  it('단계를 따라가면 완성 상태에 도착한다', () => {
    let status = null as Parameters<typeof stepFor>[0]
    const names: string[] = []

    for (let step = stepFor(status); step; step = stepFor(status)) {
      names.push(step.name)
      status = step.to
    }

    expect(names).toEqual(['date-plans', 'place-plans', 'transport-plans'])
    expect(status).toBe('TRANSPORT_PLANNED')
  })
})

describe('pipelineTimeoutDelay', () => {
  it('방금 시작했으면 타임아웃 전체', () => {
    expect(pipelineTimeoutDelay(1000, 1000)).toBe(PIPELINE_TIMEOUT_MS)
  })

  it('지난 시간만큼 줄어든다', () => {
    expect(pipelineTimeoutDelay(1000, 61_000)).toBe(PIPELINE_TIMEOUT_MS - 60_000)
  })

  it('이미 지났으면 0', () => {
    expect(pipelineTimeoutDelay(0, PIPELINE_TIMEOUT_MS)).toBe(0)
    expect(pipelineTimeoutDelay(0, PIPELINE_TIMEOUT_MS + 5000)).toBe(0)
  })
})

describe('resolveCreationStatus', () => {
  const none = { isTimedOut: false, isPipelineError: false, isDone: false }

  it('아무 일도 없으면 pending', () => {
    expect(resolveCreationStatus(none)).toBe('pending')
  })

  it('완료면 done', () => {
    expect(resolveCreationStatus({ ...none, isDone: true })).toBe('done')
  })

  it('오류는 완료보다 우선해서 failed', () => {
    expect(resolveCreationStatus({ ...none, isPipelineError: true, isDone: true })).toBe('failed')
  })

  it('타임아웃이 가장 우선', () => {
    expect(
      resolveCreationStatus({ isTimedOut: true, isPipelineError: true, isDone: true }),
    ).toBe('timeout')
  })
})
