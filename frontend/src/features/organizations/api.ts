import { useQuery } from '@tanstack/react-query'
import { api } from '@/lib/api'
import { useSave } from '@/lib/mutations'
import type { Organization, OrganizationInput } from './types'

export const orgKeys = {
  all: ['organizations'] as const,
  detail: (id: number) => ['organizations', id] as const,
}

export function useOrganizations() {
  return useQuery({
    queryKey: orgKeys.all,
    queryFn: () => api.get<Organization[]>('/api/organizations'),
  })
}

export function useOrganization(id: number) {
  return useQuery({
    queryKey: orgKeys.detail(id),
    queryFn: () => api.get<Organization>(`/api/organizations/${id}`),
  })
}

export function useCreateOrganization() {
  return useSave(
    (data: OrganizationInput) => api.post<Organization>('/api/organizations', data),
    { successMessage: 'Organization created' },
  )
}

export function useUpdateOrganization(id: number) {
  return useSave(
    (data: OrganizationInput) => api.put<Organization>(`/api/organizations/${id}`, data),
    { successMessage: 'Organization saved' },
  )
}

export function useDeleteOrganization() {
  return useSave(
    (id: number) => api.delete(`/api/organizations/${id}`),
    { successMessage: 'Organization deleted' },
  )
}
