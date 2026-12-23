import React from 'react'
import { useForm } from 'react-hook-form'
import { z } from 'zod'
import { zodResolver } from '@hookform/resolvers/zod'
import { Field, inputStyle } from '@/components/Field'
import { Button } from '@/components/Button'
import { Dialog } from '@/components/Dialog'
import { useOrganizations } from '@/features/organizations/api'
import type { Contact, ContactInput } from './types'

const schema = z.object({
  name: z.string().min(1, 'Name is required'),
  email: z.string().email('Invalid email').or(z.literal('')).optional(),
  phone: z.string().optional(),
  status: z.enum(['lead', 'qualified', 'customer']),
  organization_id: z.string().optional(),
  notes: z.string().optional(),
})

type FormValues = z.infer<typeof schema>

interface ContactFormProps {
  open: boolean
  onClose: () => void
  onSubmit: (values: ContactInput) => void
  initial?: Contact
  isPending?: boolean
  fieldErrors?: Record<string, string>
}

export function ContactForm({
  open,
  onClose,
  onSubmit,
  initial,
  isPending,
  fieldErrors,
}: ContactFormProps) {
  const { data: orgs = [] } = useOrganizations()

  const {
    register,
    handleSubmit,
    formState: { errors },
    reset,
  } = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: {
      name: initial?.name ?? '',
      email: initial?.email ?? '',
      phone: initial?.phone ?? '',
      status: initial?.status ?? 'lead',
      organization_id: initial?.organization_id != null ? String(initial.organization_id) : '',
      notes: initial?.notes ?? '',
    },
  })

  React.useEffect(() => {
    if (open) {
      reset({
        name: initial?.name ?? '',
        email: initial?.email ?? '',
        phone: initial?.phone ?? '',
        status: initial?.status ?? 'lead',
        organization_id: initial?.organization_id != null ? String(initial.organization_id) : '',
        notes: initial?.notes ?? '',
      })
    }
  }, [open, initial, reset])

  function handleFormSubmit(vals: FormValues) {
    const input: ContactInput = {
      name: vals.name,
      email: vals.email || null,
      phone: vals.phone || null,
      status: vals.status,
      organization_id: vals.organization_id ? Number(vals.organization_id) : null,
      notes: vals.notes || null,
    }
    onSubmit(input)
  }

  return (
    <Dialog open={open} onClose={onClose} title={initial ? 'Edit contact' : 'New contact'}>
      <form onSubmit={handleSubmit(handleFormSubmit)} noValidate>
        <Field label="Name" required error={errors.name?.message ?? fieldErrors?.name}>
          <input {...register('name')} style={inputStyle} placeholder="Jane Smith" />
        </Field>
        <Field label="Email" error={errors.email?.message ?? fieldErrors?.email}>
          <input
            {...register('email')}
            type="email"
            style={inputStyle}
            placeholder="jane@example.com"
          />
        </Field>
        <Field label="Phone" error={errors.phone?.message}>
          <input {...register('phone')} style={inputStyle} placeholder="+1 555 000 0000" />
        </Field>
        <Field label="Status" required error={errors.status?.message}>
          <select {...register('status')} style={inputStyle}>
            <option value="lead">Lead</option>
            <option value="qualified">Qualified</option>
            <option value="customer">Customer</option>
          </select>
        </Field>
        <Field label="Organization" error={errors.organization_id?.message}>
          <select {...register('organization_id')} style={inputStyle}>
            <option value="">— none —</option>
            {orgs.map((o) => (
              <option key={o.id} value={String(o.id)}>
                {o.name}
              </option>
            ))}
          </select>
        </Field>
        <Field label="Notes" error={errors.notes?.message}>
          <textarea
            {...register('notes')}
            style={{ ...inputStyle, minHeight: 72, resize: 'vertical' }}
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
