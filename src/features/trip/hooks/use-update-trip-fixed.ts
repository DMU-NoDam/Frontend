import { useMutation, useQueryClient } from '@tanstack/react-query'
import { tripApi } from '../api/trip-api'
import { invalidateTripSummary } from '../query/invalidate-trip-summary'

type UpdateTripFixedVariables = {
  tripId: string
  fixed: boolean
}

export function useUpdateTripFixed() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: ({ tripId, fixed }: UpdateTripFixedVariables) =>
      tripApi.updateTripFixed(tripId, fixed),
    onSuccess: (_data, { tripId }) => {
      invalidateTripSummary(queryClient, tripId)
    },
  })
}
