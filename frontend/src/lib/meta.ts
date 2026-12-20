import { useQuery } from '@tanstack/react-query'
import { api } from './api'

export interface Stage {
  key: string
  label: string
  probability: number
}

export interface Meta {
  today: string
  now: string
  stages: Stage[]
  quarter_start: string
}

export function useMeta() {
  return useQuery<Meta>({
    queryKey: ['meta'],
    queryFn: () => api.get<Meta>('/api/meta'),
    staleTime: 60_000,
  })
}

export function useToday(): string {
  const { data } = useMeta()
  return data?.today ?? new Date().toISOString().split('T')[0]
}

export function useStages(): Stage[] {
  const { data } = useMeta()
  return data?.stages ?? []
}
