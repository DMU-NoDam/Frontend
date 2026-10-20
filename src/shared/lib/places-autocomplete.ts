export type PlacePrediction = {
  placeId: string
  name: string
  description: string
  placePrediction?: GooglePlacePrediction
}

export type PlaceLocation = {
  lat: number
  lng: number
}

export type PlacesSessionToken = unknown

type GooglePlaceInstance = {
  location?: { lat(): number; lng(): number }
  fetchFields(opts: { fields: string[] }): Promise<unknown>
}

type GooglePlacePrediction = {
  placeId: string
  mainText?: { text: string }
  secondaryText?: { text: string }
  text: { text: string }
  toPlace(): GooglePlaceInstance
}

export type GoogleAutocompleteService = {
  fetchAutocompleteSuggestions: (
    request: {
      input: string
      includedPrimaryTypes?: string[]
      includedRegionCodes?: string[]
      sessionToken?: PlacesSessionToken
    },
  ) => Promise<{
    suggestions: Array<{
      placePrediction?: GooglePlacePrediction
    }>
  }>
}

const MAX_AUTOCOMPLETE_TYPES = 5

function chunkTypes(types: string[]) {
  const chunks: string[][] = []

  for (let i = 0; i < types.length; i += MAX_AUTOCOMPLETE_TYPES) {
    chunks.push(types.slice(i, i + MAX_AUTOCOMPLETE_TYPES))
  }

  return chunks
}

function mapSuggestions(
  suggestions: Array<{
    placePrediction?: GooglePlacePrediction
  }>,
) {
  return suggestions.flatMap((suggestion) => {
    const prediction = suggestion.placePrediction
    if (!prediction) return []

    return {
      placeId: prediction.placeId,
      name: prediction.mainText?.text ?? prediction.text.text,
      description:
        prediction.secondaryText?.text ?? prediction.text.text,
      placePrediction: prediction,
    }
  })
}

export const fetchPlacePredictions = (
  service: GoogleAutocompleteService | null,
  input: string,
  options?: { types?: string[]; countryCode?: string; sessionToken?: PlacesSessionToken },
): Promise<PlacePrediction[]> => {
  if (!service || !input.trim()) return Promise.resolve([])

  const typeGroups = options?.types?.length
    ? chunkTypes(options.types)
    : [undefined]

  return Promise.all(
    typeGroups.map((types) =>
      service.fetchAutocompleteSuggestions({
        input,
        includedPrimaryTypes: types,
        includedRegionCodes: options?.countryCode
          ? [options.countryCode.toUpperCase()]
          : undefined,
        sessionToken: options?.sessionToken,
      }),
    ),
  )
    .then((responses) => {
      const uniquePredictions = new Map<string, PlacePrediction>()

      responses
        .flatMap(({ suggestions }) => mapSuggestions(suggestions))
        .forEach((prediction) => {
          if (!uniquePredictions.has(prediction.placeId)) {
            uniquePredictions.set(prediction.placeId, prediction)
          }
        })

      return Array.from(uniquePredictions.values())
    })
}

export const fetchPlaceLocation = async (
  prediction: PlacePrediction,
): Promise<PlaceLocation | undefined> => {
  if (!prediction.placePrediction) return undefined

  const place = prediction.placePrediction.toPlace()

  try {
    await place.fetchFields({ fields: ['location'] })
  } catch {
    return undefined
  }

  if (!place.location) return undefined

  return {
    lat: place.location.lat(),
    lng: place.location.lng(),
  }
}

