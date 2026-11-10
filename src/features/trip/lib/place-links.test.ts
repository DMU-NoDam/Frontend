import { describe, expect, it } from 'vitest'
import { buildPlaceMapsURL, safeWebURL } from './place-links'

describe('외부 링크의 웹 프로토콜 제한', () => {
  it.each([
    undefined, '', 'not a url', '/photos/1', '//example.com/photo',
    'javascript:alert(1)', 'data:text/html,hello', 'file:///tmp/photo',
    'mailto:user@example.com', 'tel:01012345678', 'ftp://example.com/image',
    'blob:https://example.com/id', 'https://',
  ])('%j 주소를 렌더링하지 않는다', (value) => {
    expect(safeWebURL(value)).toBeUndefined()
  })

  it.each([
    ['https://example.com', 'https://example.com/'],
    ['http://example.com/photo.png', 'http://example.com/photo.png'],
    ['HTTPS://EXAMPLE.COM/a', 'https://example.com/a'],
    [' https://example.com/a ', 'https://example.com/a'],
    ['https://example.com:443/a', 'https://example.com/a'],
    ['https://example.com/a?x=1#review', 'https://example.com/a?x=1#review'],
  ])('%s 주소를 URL 형식으로 정규화한다', (input, expected) => {
    expect(safeWebURL(input)).toBe(expected)
  })

  it('한국어 경로도 유효한 웹 링크로 유지한다', () => {
    const result = safeWebURL('https://example.com/사진')
    expect(result).toBeDefined()
    expect(decodeURI(result!)).toBe('https://example.com/사진')
  })
})

describe('Google Maps 검색 링크', () => {
  it('장소 이름과 주소를 하나의 검색어로 전달한다', () => {
    const result = new URL(buildPlaceMapsURL({
      name: '도쿄 타워', address: '東京都 港区', googleId: 'place-id',
    }))
    expect(result.origin).toBe('https://www.google.com')
    expect(result.pathname).toBe('/maps/search/')
    expect(result.searchParams.get('api')).toBe('1')
    expect(result.searchParams.get('query')).toBe('도쿄 타워 東京都 港区')
    expect(result.searchParams.get('query_place_id')).toBe('place-id')
  })

  it.each(['', ' ', '\n\t'])('공백 Google ID %j는 매개변수에서 제외한다', (googleId) => {
    const result = new URL(buildPlaceMapsURL({ name: '카페', address: '주소', googleId }))
    expect(result.searchParams.has('query_place_id')).toBe(false)
  })

  it('Google ID의 앞뒤 공백만 제거한다', () => {
    const result = new URL(buildPlaceMapsURL({ name: '카페', address: '', googleId: '  id-123  ' }))
    expect(result.searchParams.get('query_place_id')).toBe('id-123')
    expect(result.searchParams.get('query')).toBe('카페 ')
  })

  it('검색어의 특수문자가 추가 query parameter로 해석되지 않는다', () => {
    const name = 'A&B #1?query_place_id=other'
    const address = '서울 + 도쿄 / 100%'
    const result = new URL(buildPlaceMapsURL({ name, address, googleId: 'actual&x=1' }))
    expect([...result.searchParams.keys()]).toEqual(['api', 'query', 'query_place_id'])
    expect(result.searchParams.get('query')).toBe(`${name} ${address}`)
    expect(result.searchParams.get('query_place_id')).toBe('actual&x=1')
    expect(result.hash).toBe('')
  })

  it('빈 이름과 주소도 기존 검색어 조합 규칙을 유지한다', () => {
    const result = new URL(buildPlaceMapsURL({ name: '', address: '', googleId: '' }))
    expect(result.searchParams.get('query')).toBe(' ')
  })
})
