import { useQuery } from '@tanstack/react-query'
import { api } from '@/lib/api'
import { useSave } from '@/lib/mutations'
import type { Contact, ContactInput, ContactStatus } from './types'

export const contactKeys = {
  all: (status?: ContactStatus) => status ? ['contacts', status] : ['contacts'] as const,
  detail: (id: number) => ['contacts', id] as const,
}

export function useContacts(status?: ContactStatus) {
  return useQuery({
    queryKey: contactKeys.all(status),
    queryFn: () => {
      const qs = status ? `?status=${status}` : ''
      return api.get<Contact[]>(`/api/contacts${qs}`)
    },
  })
}

export function useContact(id: number) {
  return useQuery({
    queryKey: contactKeys.detail(id),
    queryFn: () => api.get<Contact>(`/api/contacts/${id}`),
  })
}

export function useCreateContact() {
  return useSave(
    (data: ContactInput) => api.post<Contact>('/api/contacts', data),
    { successMessage: 'Contact created' },
  )
}

export function useUpdateContact(id: number) {
  return useSave(
    (data: ContactInput) => api.put<Contact>(`/api/contacts/${id}`, data),
    { successMessage: 'Contact saved' },
  )
}

export function useDeleteContact() {
  return useSave(
    (id: number) => api.delete(`/api/contacts/${id}`),
    { successMessage: 'Contact deleted' },
  )
}
