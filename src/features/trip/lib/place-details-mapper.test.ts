import { describe, expect, it, vi } from 'vitest'
import { mapPlaceDetails } from './place-details-mapper'
import type { PlaceDetails } from './place-details-mapper'

describe('장소 상세의 누락 필드', () => {
  it('없는 목록은 빈 목록, 없는 스칼라는 undefined로 보존한다', () => {
    expect(mapPlaceDetails({})).toEqual({
      name: undefined, address: undefined, rating: undefined, ratingCount: undefined,
      hours: [], photos: [], reviews: [], attributions: [],
    })
  })

  it('null 스칼라와 영업시간 부재를 구분한다', () => {
    const result = mapPlaceDetails({
      displayName: null, formattedAddress: null, rating: null,
      userRatingCount: null, regularOpeningHours: null,
    })
    expect(result.name).toBeNull()
    expect(result.address).toBeNull()
    expect(result.rating).toBeNull()
    expect(result.ratingCount).toBeNull()
    expect(result.hours).toEqual([])
  })

  it('평점과 평가 수 0은 누락으로 취급하지 않는다', () => {
    const result = mapPlaceDetails({ displayName: '', formattedAddress: '', rating: 0, userRatingCount: 0 })
    expect(result.name).toBe('')
    expect(result.address).toBe('')
    expect(result.rating).toBe(0)
    expect(result.ratingCount).toBe(0)
  })

  it('기본 배열은 호출 사이에 공유되지 않는다', () => {
    const first = mapPlaceDetails({})
    const second = mapPlaceDetails({})
    expect(first.hours).not.toBe(second.hours)
    expect(first.photos).not.toBe(second.photos)
    expect(first.reviews).not.toBe(second.reviews)
    expect(first.attributions).not.toBe(second.attributions)
  })
})

describe('사진 URI와 출처', () => {
  it('첫 6개 사진만 요청하고 800×600 크기를 전달한다', () => {
    const photos = Array.from({ length: 8 }, (_, index) => ({
      authorAttributions: [{ displayName: `author-${index}` }],
      getURI: vi.fn(() => `https://example.com/${index}.jpg`),
    }))
    const result = mapPlaceDetails({ photos })
    expect(result.photos).toHaveLength(6)
    expect(photos).toHaveLength(8)
    photos.forEach((photo, index) => {
      if (index < 6) {
        expect(photo.getURI).toHaveBeenCalledExactlyOnceWith({ maxWidth: 800, maxHeight: 600 })
        expect(result.photos[index].url).toBe(`https://example.com/${index}.jpg`)
        expect(result.photos[index].authors).toBe(photo.authorAttributions)
      } else {
        expect(photo.getURI).not.toHaveBeenCalled()
      }
    })
  })

  it('SDK 사진 메서드의 this 문맥을 유지한다', () => {
    const photo = {
      authorAttributions: [],
      uri: 'https://example.com/receiver.jpg',
      getURI() { return this.uri },
    }
    expect(mapPlaceDetails({ photos: [photo] }).photos[0].url).toBe(photo.uri)
  })

  it('사진 URI 실패를 삼키지 않고 query 오류 처리로 전달한다', () => {
    const error = new Error('photo unavailable')
    const photo = { authorAttributions: [], getURI: () => { throw error } }
    expect(() => mapPlaceDetails({ photos: [photo] })).toThrow(error)
  })
})

describe('영업시간·리뷰·제공자 정보', () => {
  it('입력 순서와 출처를 변형하지 않고 보존한다', () => {
    const input: PlaceDetails = {
      displayName: '도쿄 카페', formattedAddress: '도쿄 1번지', rating: 4.8, userRatingCount: 123,
      regularOpeningHours: { weekdayDescriptions: ['월요일: 휴무', '화요일: 10:00–18:00'] },
      reviews: [{ text: '좋아요', rating: 5, authorAttribution: { displayName: '여행자', uri: 'https://example.com' } }],
      attributions: [{ provider: 'Provider', providerURI: 'https://provider.example' }],
    }
    const before = structuredClone(input)
    const result = mapPlaceDetails(input)
    expect(input).toEqual(before)
    expect(result.hours).toBe(input.regularOpeningHours!.weekdayDescriptions)
    expect(result.reviews).toBe(input.reviews)
    expect(result.attributions).toBe(input.attributions)
    expect(result.name).toBe('도쿄 카페')
    expect(result.ratingCount).toBe(123)
  })
})
