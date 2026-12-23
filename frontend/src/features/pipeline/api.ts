import { useQuery } from '@tanstack/react-query'
import { api } from '@/lib/api'
import { useSave } from '@/lib/mutations'
import type { PipelineData } from './types'

export const pipelineKeys = {
  all: ['pipeline'] as const,
}

export function usePipeline() {
  return useQuery({
    queryKey: pipelineKeys.all,
    queryFn: () => api.get<PipelineData>('/api/pipeline'),
  })
}

export function useUpdatePosition() {
  return useSave(
    ({
      dealId,
      stage,
      above_position,
      below_position,
    }: {
      dealId: number
      stage: string
      above_position?: number | null
      below_position?: number | null
    }) =>
      api.patch(`/api/deals/${dealId}/position`, {
        stage,
        above_position: above_position ?? null,
        below_position: below_position ?? null,
      }),
  )
}
