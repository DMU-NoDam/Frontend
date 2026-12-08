import { parsePendingTripForm, type PendingReadResult } from './pending-trip-form'

export const PENDING_TRIP_KEY = 'trip_form_pending'

type PendingStorage = Pick<Storage, 'getItem' | 'removeItem'>
type StorageProvider = () => PendingStorage
const browserSession: StorageProvider = () => sessionStorage

// 저장소 객체 접근 자체도 브라우저 설정에 따라 예외를 던질 수 있다.
export function readPendingTripForm(getStorage: StorageProvider = browserSession): PendingReadResult {
  try {
    return parsePendingTripForm(getStorage().getItem(PENDING_TRIP_KEY))
  } catch {
    return { ok: false, hadData: true }
  }
}

// 정리 실패가 서버 성공 처리나 첫 입력 화면으로의 복귀를 중단하지 않게 한다.
export function clearPendingTripForm(getStorage: StorageProvider = browserSession): boolean {
  try {
    getStorage().removeItem(PENDING_TRIP_KEY)
    return true
  } catch {
    return false
  }
}
