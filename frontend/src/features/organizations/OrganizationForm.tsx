import React from 'react'
import { useForm } from 'react-hook-form'
import { z } from 'zod'
import { zodResolver } from '@hookform/resolvers/zod'
import { Field, inputStyle } from '@/components/Field'
import { Button } from '@/components/Button'
import { Dialog } from '@/components/Dialog'
import type { Organization } from './types'

const schema = z.object({
  name: z.string().min(1, 'Name is required'),
  industry: z.string().optional(),
  website: z.string().optional(),
  notes: z.string().optional(),
})

type FormValues = z.infer<typeof schema>

interface OrganizationFormProps {
  open: boolean
  onClose: () => void
  onSubmit: (values: FormValues) => void
  initial?: Organization
  isPending?: boolean
  fieldErrors?: Record<string, string>
}

export function OrganizationForm({
  open,
  onClose,
  onSubmit,
  initial,
  isPending,
  fieldErrors,
}: OrganizationFormProps) {
  const {
    register,
    handleSubmit,
    formState: { errors },
    reset,
  } = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: {
      name: initial?.name ?? '',
      industry: initial?.industry ?? '',
      website: initial?.website ?? '',
      notes: initial?.notes ?? '',
    },
  })

  React.useEffect(() => {
    if (open) {
      reset({
        name: initial?.name ?? '',
        industry: initial?.industry ?? '',
        website: initial?.website ?? '',
        notes: initial?.notes ?? '',
      })
    }
  }, [open, initial, reset])

  return (
    <Dialog
      open={open}
      onClose={onClose}
      title={initial ? 'Edit organization' : 'New organization'}
    >
      <form onSubmit={handleSubmit(onSubmit)} noValidate>
        <Field label="Name" required error={errors.name?.message ?? fieldErrors?.name}>
          <input {...register('name')} style={inputStyle} placeholder="Acme Corp" />
        </Field>
        <Field label="Industry" error={errors.industry?.message}>
          <input {...register('industry')} style={inputStyle} placeholder="Software" />
        </Field>
        <Field label="Website" error={errors.website?.message}>
          <input {...register('website')} style={inputStyle} placeholder="acme.com" />
        </Field>
        <Field label="Notes" error={errors.notes?.message}>
          <textarea
            {...register('notes')}
            style={{ ...inputStyle, minHeight: 80, resize: 'vertical' }}
            placeholder="Any notes…"
          />
        </Field>
        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 'var(--space-2)' }}>
          <Button type="button" variant="ghost" onClick={onClose} disabled={isPending}>
            Cancel
          </Button>
          <Button type="submit" disabled={isPending}>
            {isPending ? 'Saving…' : 'Save'}
          </Button>
        </div>
      </form>
    </Dialog>
  )
}
