import { describe, expect, it, vi } from 'vitest'
import {
  fetchPlaceLocation,
  fetchPlacePredictions,
  type GoogleAutocompleteService,
  type PlacePrediction,
} from './places-autocomplete'

type Prediction = NonNullable<PlacePrediction['placePrediction']>
type Place = ReturnType<Prediction['toPlace']>
type Response = Awaited<ReturnType<GoogleAutocompleteService['fetchAutocompleteSuggestions']>>

function prediction(id: string, overrides: Partial<Prediction> = {}): Prediction {
  return {
    placeId: id,
    text: { text: `${id} 전체 주소` },
    toPlace: () => ({ fetchFields: async () => undefined }),
    ...overrides,
  }
}

function service(response: Response = { suggestions: [] }) {
  return { fetchAutocompleteSuggestions: vi.fn<GoogleAutocompleteService['fetchAutocompleteSuggestions']>()
    .mockResolvedValue(response) }
}

function selected(place: Place): PlacePrediction {
  return {
    placeId: 'selected',
    name: '선택한 장소',
    description: '주소',
    placePrediction: prediction('selected', { toPlace: () => place }),
  }
}

describe('fetchPlacePredictions requests', () => {
  it('준비 전에는 외부 요청 없이 빈 결과를 반환한다', async () => {
    await expect(fetchPlacePredictions(null, '도쿄')).resolves.toEqual([])
  })

  it.each(['', ' ', '\n\t'])('빈 검색어 %j는 API를 호출하지 않는다', async (input) => {
    const api = service()
    await expect(fetchPlacePredictions(api, input)).resolves.toEqual([])
    expect(api.fetchAutocompleteSuggestions).not.toHaveBeenCalled()
  })

  it('검색어와 세션 토큰을 보존하고 국가 코드만 대문자로 전달한다', async () => {
    const api = service()
    const sessionToken = { session: 'one-search-session' }
    await fetchPlacePredictions(api, ' 東京駅 ', { countryCode: 'jp', sessionToken })
    expect(api.fetchAutocompleteSuggestions).toHaveBeenCalledExactlyOnceWith({
      input: ' 東京駅 ',
      includedPrimaryTypes: undefined,
      includedRegionCodes: ['JP'],
      sessionToken,
    })
    expect(api.fetchAutocompleteSuggestions.mock.calls[0][0].sessionToken).toBe(sessionToken)
  })

  it.each([undefined, []])('종류 필터 %j이면 제한 없는 요청을 한 번 보낸다', async (types) => {
    const api = service()
    await fetchPlacePredictions(api, '서울', { types })
    expect(api.fetchAutocompleteSuggestions).toHaveBeenCalledExactlyOnceWith({
      input: '서울',
      includedPrimaryTypes: undefined,
      includedRegionCodes: undefined,
      sessionToken: undefined,
    })
  })

  it.each([1, 5, 6, 10, 11])('종류 %i개를 최대 5개씩 원래 순서로 요청한다', async (count) => {
    const api = service()
    const types = Array.from({ length: count }, (_, index) => `type-${index}`)
    const original = [...types]
    const sessionToken = {}
    await fetchPlacePredictions(api, '교토', { types, countryCode: 'jp', sessionToken })
    const requests = api.fetchAutocompleteSuggestions.mock.calls.map(([request]) => request)
    expect(requests).toHaveLength(Math.ceil(count / 5))
    expect(requests.flatMap((request) => request.includedPrimaryTypes)).toEqual(original)
    for (const request of requests) {
      expect(request.includedPrimaryTypes?.length).toBeLessThanOrEqual(5)
      expect(request.sessionToken).toBe(sessionToken)
      expect(request.includedRegionCodes).toEqual(['JP'])
    }
    expect(types).toEqual(original)
  })

  it('종류별 요청 하나가 실패하면 부분 성공 목록으로 숨기지 않는다', async () => {
    const failure = new Error('quota exceeded')
    const api = service({ suggestions: [{ placePrediction: prediction('ok') }] })
    api.fetchAutocompleteSuggestions.mockRejectedValueOnce(failure)
    await expect(fetchPlacePredictions(api, '공원', {
      types: ['park', 'museum', 'cafe', 'restaurant', 'hotel', 'store'],
    })).rejects.toBe(failure)
  })
})

describe('fetchPlacePredictions results', () => {
  it('장소 예측이 아닌 제안은 제외하고 이름과 보조 주소를 표시한다', async () => {
    const original = prediction('station', {
      mainText: { text: '도쿄역' },
      secondaryText: { text: '일본 도쿄도' },
    })
    const api = service({ suggestions: [{}, { placePrediction: original }] })
    const result = await fetchPlacePredictions(api, '도쿄')
    expect(result).toEqual([{
      placeId: 'station', name: '도쿄역', description: '일본 도쿄도', placePrediction: original,
    }])
    expect(result[0].placePrediction).toBe(original)
  })

  it('이름이나 보조 주소가 없으면 전체 표시 텍스트를 사용한다', async () => {
    const api = service({ suggestions: [{ placePrediction: prediction('fallback') }] })
    const [result] = await fetchPlacePredictions(api, '검색')
    expect(result.name).toBe('fallback 전체 주소')
    expect(result.description).toBe('fallback 전체 주소')
  })

  it('API가 명시한 빈 문자열은 누락 값으로 바꾸지 않는다', async () => {
    const api = service({ suggestions: [{ placePrediction: prediction('empty', {
      mainText: { text: '' }, secondaryText: { text: '' },
    }) }] })
    const [result] = await fetchPlacePredictions(api, '검색')
    expect(result.name).toBe('')
    expect(result.description).toBe('')
  })

  it('서로 다른 요청의 중복 ID는 처음 등장한 정보와 순서를 유지한다', async () => {
    const first = prediction('same', { mainText: { text: '첫 응답' } })
    let resolveFirst!: (response: Response) => void
    const api = service()
    api.fetchAutocompleteSuggestions
      .mockImplementationOnce(() => new Promise((resolve) => { resolveFirst = resolve }))
      .mockResolvedValueOnce({ suggestions: [
        { placePrediction: prediction('same', { mainText: { text: '나중 요청' } }) },
        { placePrediction: prediction('last') },
      ] })
    const pending = fetchPlacePredictions(api, '장소', {
      types: ['a', 'b', 'c', 'd', 'e', 'f'],
    })
    resolveFirst({ suggestions: [
      { placePrediction: first }, { placePrediction: prediction('middle') },
    ] })
    const results = await pending
    expect(results.map((result) => result.placeId)).toEqual(['same', 'middle', 'last'])
    expect(results[0].name).toBe('첫 응답')
    expect(results[0].placePrediction).toBe(first)
  })
})

describe('fetchPlaceLocation', () => {
  it('Google 예측 객체가 없는 저장된 장소는 좌표를 조회하지 않는다', async () => {
    await expect(fetchPlaceLocation({ placeId: 'saved', name: '저장됨', description: '' }))
      .resolves.toBeUndefined()
  })

  it('location 필드만 조회하고 위도·경도 0도 유효한 값으로 보존한다', async () => {
    const fetchFields = vi.fn().mockResolvedValue(undefined)
    const place = { fetchFields, location: { lat: () => 0, lng: () => 0 } }
    await expect(fetchPlaceLocation(selected(place))).resolves.toEqual({ lat: 0, lng: 0 })
    expect(fetchFields).toHaveBeenCalledExactlyOnceWith({ fields: ['location'] })
  })

  it('필드 조회가 끝난 후 채워진 좌표를 읽는다', async () => {
    const place: Place = {
      fetchFields: async () => {
        place.location = { lat: () => -33.8688, lng: () => 151.2093 }
      },
    }
    await expect(fetchPlaceLocation(selected(place)))
      .resolves.toEqual({ lat: -33.8688, lng: 151.2093 })
  })

  it('좌표 필드가 없는 장소는 undefined를 반환한다', async () => {
    await expect(fetchPlaceLocation(selected({ fetchFields: async () => undefined })))
      .resolves.toBeUndefined()
  })

  it('필드 조회 실패는 오래된 좌표가 있어도 undefined를 반환한다', async () => {
    const place: Place = {
      fetchFields: async () => { throw new Error('network failure') },
      location: { lat: () => 1, lng: () => 2 },
    }
    await expect(fetchPlaceLocation(selected(place))).resolves.toBeUndefined()
  })
})
