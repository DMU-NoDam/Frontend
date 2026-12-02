import type { PlaceInfo } from '../types/plan-types'

// 외부 제공자가 준 링크와 이미지 주소는 웹 프로토콜만 렌더링한다.
export function safeWebURL(value?: string): string | undefined {
  if (!value) return undefined
  try {
    const url = new URL(value)
    return ['https:', 'http:'].includes(url.protocol) ? url.href : undefined
  } catch {
    return undefined
  }
}

export function buildPlaceMapsURL(place: Pick<PlaceInfo, 'googleId' | 'name' | 'address'>): string {
  const googleId = place.googleId?.trim()
  const params = new URLSearchParams({ api: '1', query: `${place.name} ${place.address}` })
  if (googleId) params.set('query_place_id', googleId)
  return `https://www.google.com/maps/search/?${params}`
}
