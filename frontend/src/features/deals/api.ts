import { useQuery } from '@tanstack/react-query'
import { api } from '@/lib/api'
import { useSave } from '@/lib/mutations'
import type { Deal, DealInput, DealStage } from './types'

export const dealKeys = {
  all: ['deals'] as const,
  detail: (id: number) => ['deals', id] as const,
}

export function useDeals() {
  return useQuery({
    queryKey: dealKeys.all,
    queryFn: () => api.get<Deal[]>('/api/deals'),
  })
}

export function useDeal(id: number) {
  return useQuery({
    queryKey: dealKeys.detail(id),
    queryFn: () => api.get<Deal>(`/api/deals/${id}`),
  })
}

export function useCreateDeal() {
  return useSave(
    (data: DealInput) => api.post<Deal>('/api/deals', data),
    { successMessage: 'Deal created' },
  )
}

export function useUpdateDeal(id: number) {
  return useSave(
    (data: DealInput) => api.put<Deal>(`/api/deals/${id}`, data),
    { successMessage: 'Deal saved' },
  )
}

export function useChangeDealStage(id: number) {
  return useSave(
    (data: { stage: DealStage; expected_close_date?: string | null }) =>
      api.patch<Deal>(`/api/deals/${id}/stage`, data),
  )
}

export function useDeleteDeal() {
  return useSave(
    (id: number) => api.delete(`/api/deals/${id}`),
    { successMessage: 'Deal deleted' },
  )
}
