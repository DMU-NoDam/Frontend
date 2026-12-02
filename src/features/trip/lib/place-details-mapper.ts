export type PlaceAuthor = { displayName: string; uri?: string }
type PlacePhoto = {
  authorAttributions: PlaceAuthor[]
  getURI(options: { maxWidth: number; maxHeight: number }): string
}
type PlaceReview = {
  authorAttribution?: PlaceAuthor
  rating?: number
  text?: string
  relativePublishTimeDescription?: string
}
export type PlaceDetails = {
  displayName?: string | null
  formattedAddress?: string | null
  rating?: number | null
  userRatingCount?: number | null
  regularOpeningHours?: { weekdayDescriptions: string[] } | null
  photos?: PlacePhoto[]
  reviews?: PlaceReview[]
  attributions?: { provider?: string; providerURI?: string }[]
}

export function mapPlaceDetails(place: PlaceDetails) {
  return {
    name: place.displayName,
    address: place.formattedAddress,
    rating: place.rating,
    ratingCount: place.userRatingCount,
    hours: place.regularOpeningHours?.weekdayDescriptions ?? [],
    photos: (place.photos ?? []).slice(0, 6).map((photo) => ({
      url: photo.getURI({ maxWidth: 800, maxHeight: 600 }),
      authors: photo.authorAttributions,
    })),
    reviews: place.reviews ?? [],
    attributions: place.attributions ?? [],
  }
}
