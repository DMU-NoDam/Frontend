import { useEffect, useRef, useState } from 'react'
import { loadGoogleMapsScript } from '@/shared/lib/google-maps-loader'

import {
  fetchPlacePredictions,
  fetchPlaceLocation,
  type GoogleAutocompleteService,
  type PlacePrediction,
  type PlacesSessionToken,
} from '@/shared/lib/places-autocomplete'
export type { PlacePrediction, PlaceLocation, PlacesSessionToken } from '@/shared/lib/places-autocomplete'

type GooglePlacesLibrary = {
  AutocompleteSuggestion: GoogleAutocompleteService
  AutocompleteSessionToken: new () => PlacesSessionToken
}

let placesLibraryPromise: Promise<GooglePlacesLibrary> | null = null

function getPlacesLibrary() {
  if (!window.google?.maps?.importLibrary) return null

  placesLibraryPromise ??= window.google.maps.importLibrary('places') as Promise<GooglePlacesLibrary>
  return placesLibraryPromise
}

function waitForPlacesLibrary() {
  return new Promise<GooglePlacesLibrary | null>((resolve) => {
    const startedAt = Date.now()

    const check = () => {
      const placesLibrary = getPlacesLibrary()
      if (placesLibrary) {
        placesLibrary.then(resolve).catch(() => resolve(null))
        return
      }

      if (Date.now() - startedAt > 10000) {
        resolve(null)
        return
      }

      window.setTimeout(check, 100)
    }

    check()
  })
}

export function usePlacesAutocomplete() {
  const [isReady, setIsReady] = useState(false)
  const serviceRef = useRef<GoogleAutocompleteService | null>(null)
  const placesLibraryRef = useRef<GooglePlacesLibrary | null>(null)

  useEffect(() => {
    let cancelled = false

    const init = async () => {
      await loadGoogleMapsScript().catch(() => undefined)
      if (cancelled) return

      const placesLibrary = await waitForPlacesLibrary()
      if (!placesLibrary || cancelled) return

      const { AutocompleteSuggestion } = placesLibrary

      placesLibraryRef.current = placesLibrary
      serviceRef.current = AutocompleteSuggestion
      setIsReady(true)
    }

    init()

    return () => {
      cancelled = true
    }
  }, [])

  const getPredictions = (
    input: string,
    options?: { types?: string[]; countryCode?: string; sessionToken?: PlacesSessionToken },
  ): Promise<PlacePrediction[]> => fetchPlacePredictions(serviceRef.current, input, options)

  const createSessionToken = (): PlacesSessionToken | null => {
    if (!placesLibraryRef.current) return null
    return new placesLibraryRef.current.AutocompleteSessionToken()
  }

  return { isReady, getPredictions, createSessionToken, getPlaceLocation: fetchPlaceLocation }
}
