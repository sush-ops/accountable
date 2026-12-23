import { useQuery } from '@tanstack/react-query'
import { api } from '@/lib/api'
import { useSave } from '@/lib/mutations'
import type { DashboardData, FollowUpItem } from './types'

export const dashboardKeys = {
  all: ['dashboard'] as const,
}

export function useDashboard() {
  return useQuery({
    queryKey: dashboardKeys.all,
    queryFn: () => api.get<DashboardData>('/api/dashboard'),
  })
}

export function useMarkDone() {
  return useSave(
    ({ item }: { item: FollowUpItem }) => {
      const body = {
        type: item.type,
        description: item.description ?? '',
        occurred_at: item.occurred_at,
        follow_up_date: item.follow_up_date,
        follow_up_done: true,
      }
      return item.source === 'contact'
        ? api.put('/api/contact-activities/' + item.id, body)
        : api.put('/api/deal-activities/' + item.id, body)
    },
    { successMessage: 'Follow-up marked done' },
  )
}
