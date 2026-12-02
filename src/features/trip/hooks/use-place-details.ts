import { useQuery } from '@tanstack/react-query'
import { waitForGoogleMaps } from '@/shared/lib/google-maps-loader'
import { mapPlaceDetails } from '../lib/place-details-mapper'
import type { PlaceDetails } from '../lib/place-details-mapper'
export type { PlaceAuthor } from '../lib/place-details-mapper'

type GooglePlace = PlaceDetails & {
  fetchFields(options: { fields: string[] }): Promise<unknown>
}
type PlacesLibrary = {
  Place: new (options: { id: string; requestedLanguage: string }) => GooglePlace
}

export function usePlaceDetails(googleId: string | undefined) {
  return useQuery({
    queryKey: ['google-place-details', googleId, 'ko'],
    enabled: Boolean(googleId),
    retry: false,
    staleTime: 5 * 60 * 1000,
    gcTime: 5 * 60 * 1000,
    queryFn: async () => {
      if (!googleId) throw new Error('Missing place ID')
      await waitForGoogleMaps()
      if (!window.google) throw new Error('Google Maps unavailable')
      const { Place } = await window.google.maps.importLibrary('places') as PlacesLibrary
      const place = new Place({ id: googleId, requestedLanguage: 'ko' })
      await place.fetchFields({
        fields: ['displayName', 'formattedAddress', 'rating', 'userRatingCount', 'regularOpeningHours', 'photos', 'reviews'],
      })
      return mapPlaceDetails(place)
    },
  })
}
