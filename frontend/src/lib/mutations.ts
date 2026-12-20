import { useMutation, useQueryClient } from '@tanstack/react-query'
import { api, ApiError } from './api'
import { toast } from 'sonner'

export function useSave<TData, TVariables>(
  mutationFn: (vars: TVariables) => Promise<TData>,
  options?: {
    onSuccess?: (data: TData) => void
    successMessage?: string
  },
) {
  const qc = useQueryClient()
  return useMutation<TData, ApiError, TVariables>({
    mutationFn,
    onSuccess: (data) => {
      qc.invalidateQueries()
      options?.onSuccess?.(data)
      if (options?.successMessage) {
        toast.success(options.successMessage)
      }
    },
    onError: (err) => {
      toast.error(err.message ?? 'Something went wrong')
    },
  })
}
