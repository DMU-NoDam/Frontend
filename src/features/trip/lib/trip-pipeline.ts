import type { TripCreationStatus } from '@/app/store/trip-creation-store'
import type { PlanStatus } from '../types/trip-types'

export const PIPELINE_TIMEOUT_MS = 30 * 60 * 1000

export type PipelineStepName = 'date-plans' | 'place-plans' | 'transport-plans'

export type PipelineStep = {
  name: PipelineStepName
  from: (PlanStatus | null)[]
  to: PlanStatus
}

// 백엔드 파이프라인:
//   null -> date-plans -> CREATED/FIXED_PLANNED -> place-plans -> AI_PLANNED
//        -> transport-plans -> TRANSPORT_PLANNED (완료)
// 백엔드가 동기라(89a8429) 각 단계는 작업이 끝난 뒤 응답한다. 그래서 성공 후의 planStatus를
// 서버에 다시 묻지 않고 `to`로 그대로 알 수 있다 — 단계 사이 폴링이 필요 없는 이유다.
export const PIPELINE: PipelineStep[] = [
  { name: 'date-plans', from: [null], to: 'CREATED' },
  // FIXED_PLANNED = AI 일정 생성 중 실패해 멈춘 상태. 같은 단계를 다시 호출하면
  // 백엔드가 고정 일정은 건너뛰고 AI 일정만 재생성한다.
  { name: 'place-plans', from: ['CREATED', 'FIXED_PLANNED'], to: 'AI_PLANNED' },
  { name: 'transport-plans', from: ['AI_PLANNED'], to: 'TRANSPORT_PLANNED' },
]

// 남은 단계가 없으면 null = 일정 완성 (TRANSPORT_PLANNED, 또는 완성 후 수정 중인 EDIT)
export const stepFor = (planStatus: PlanStatus | null): PipelineStep | null =>
  PIPELINE.find((step) => step.from.includes(planStatus)) ?? null

// 생성 타임아웃까지 남은 시간. 이미 지났으면 0 (바로 타임아웃).
export function pipelineTimeoutDelay(startedAt: number, now: number): number {
  const remaining = PIPELINE_TIMEOUT_MS - (now - startedAt)
  return remaining > 0 ? remaining : 0
}

// 파이프라인 오류는 pending이 아니라 failed다 — pending으로 두면 실패해도 로딩 화면이
// 계속 걸린다 (TripCreatePage가 pending을 "생성 중"으로 읽는다).
export function resolveCreationStatus(flags: {
  isTimedOut: boolean
  isPipelineError: boolean
  isDone: boolean
}): TripCreationStatus {
  if (flags.isTimedOut) return 'timeout'
  if (flags.isPipelineError) return 'failed'
  if (flags.isDone) return 'done'
  return 'pending'
}
