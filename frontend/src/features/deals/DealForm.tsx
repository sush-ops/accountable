import React from 'react'
import { useForm } from 'react-hook-form'
import { z } from 'zod'
import { zodResolver } from '@hookform/resolvers/zod'
import { Field, inputStyle } from '@/components/Field'
import { Button } from '@/components/Button'
import { Dialog } from '@/components/Dialog'
import { useOrganizations } from '@/features/organizations/api'
import { useContacts } from '@/features/contacts/api'
import { defaultProbability, STAGE_ORDER, STAGE_LABELS } from './stages'
import { useToday } from '@/lib/meta'
import type { Deal, DealInput, DealStage } from './types'

const schema = z.object({
  name: z.string().min(1, 'Name is required'),
  value: z.coerce.number().min(0, 'Value must be 0 or more'),
  stage: z.enum(['new', 'qualified', 'proposal', 'negotiation', 'won', 'lost']),
  probability: z.coerce.number().min(0).max(100),
  probability_overridden: z.boolean().optional(),
  expected_close_date: z.string().optional(),
  organization_id: z.string().optional(),
  contact_id: z.string().optional(),
  notes: z.string().optional(),
})

type FormValues = z.infer<typeof schema>

interface DealFormProps {
  open: boolean
  onClose: () => void
  onSubmit: (values: DealInput) => void
  initial?: Deal
  initialStage?: DealStage
  isPending?: boolean
  fieldErrors?: Record<string, string>
}

export function DealForm({
  open,
  onClose,
  onSubmit,
  initial,
  initialStage,
  isPending,
  fieldErrors,
}: DealFormProps) {
  const { data: orgs = [] } = useOrganizations()
  const { data: allContacts = [] } = useContacts()
  const today = useToday()

  const defaultStage = initialStage ?? initial?.stage ?? 'new'
  const defaultProb = initial?.probability_overridden
    ? initial.probability
    : defaultProbability(defaultStage)

  const {
    register,
    handleSubmit,
    watch,
    setValue,
    formState: { errors },
    reset,
  } = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: {
      name: initial?.name ?? '',
      value: initial?.value ?? 0,
      stage: defaultStage,
      probability: defaultProb,
      probability_overridden: initial?.probability_overridden ?? false,
      expected_close_date: initial?.expected_close_date ?? '',
      organization_id: initial?.organization_id != null ? String(initial.organization_id) : '',
      contact_id: initial?.contact_id != null ? String(initial.contact_id) : '',
      notes: initial?.notes ?? '',
    },
  })

  React.useEffect(() => {
    if (open) {
      reset({
        name: initial?.name ?? '',
        value: initial?.value ?? 0,
        stage: defaultStage,
        probability: initial?.probability_overridden
          ? initial.probability
          : defaultProbability(defaultStage),
        probability_overridden: initial?.probability_overridden ?? false,
        expected_close_date: initial?.expected_close_date ?? '',
        organization_id: initial?.organization_id != null ? String(initial.organization_id) : '',
        contact_id: initial?.contact_id != null ? String(initial.contact_id) : '',
        notes: initial?.notes ?? '',
      })
    }
  }, [open, initial, defaultStage, reset])

  // eslint-disable-next-line react-hooks/incompatible-library
  const watchedStage = watch('stage') as DealStage
  const watchedOrgId = watch('organization_id')
  const isClosedStage = watchedStage === 'won' || watchedStage === 'lost'

  // Auto-fill probability when stage changes (unless overridden)
  function handleStageChange(e: React.ChangeEvent<HTMLSelectElement>) {
    const newStage = e.target.value as DealStage
    setValue('stage', newStage)
    setValue('probability_overridden', false)
    setValue('probability', defaultProbability(newStage))
    if ((newStage === 'won' || newStage === 'lost') && today) {
      setValue('expected_close_date', today)
    }
  }

  // If prob is manually changed, mark overridden
  function handleProbChange(e: React.ChangeEvent<HTMLInputElement>) {
    setValue('probability', Number(e.target.value))
    if (!isClosedStage) setValue('probability_overridden', true)
  }

  // Sort contacts: org's contacts first, then rest
  const orgId = watchedOrgId ? Number(watchedOrgId) : null
  const sortedContacts = orgId
    ? [
        ...allContacts.filter((c) => c.organization_id === orgId),
        ...allContacts.filter((c) => c.organization_id !== orgId),
      ]
    : allContacts

  function handleFormSubmit(vals: FormValues) {
    const input: DealInput = {
      name: vals.name,
      value: vals.value,
      stage: vals.stage as DealStage,
      probability: vals.probability,
      probability_overridden: vals.probability_overridden ?? false,
      expected_close_date: vals.expected_close_date || null,
      organization_id: vals.organization_id ? Number(vals.organization_id) : null,
      contact_id: vals.contact_id ? Number(vals.contact_id) : null,
      notes: vals.notes || null,
    }
    onSubmit(input)
  }

  return (
    <Dialog open={open} onClose={onClose} title={initial ? 'Edit deal' : 'New deal'}>
      <form onSubmit={handleSubmit(handleFormSubmit)} noValidate>
        <Field label="Name" required error={errors.name?.message ?? fieldErrors?.name}>
          <input {...register('name')} style={inputStyle} placeholder="Deal name" />
        </Field>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 'var(--space-3)' }}>
          <Field label="Value ($)" required error={errors.value?.message}>
            <input {...register('value')} type="number" min="0" step="1" style={inputStyle} />
          </Field>
          <Field label="Stage" required error={errors.stage?.message}>
            <select {...register('stage')} onChange={handleStageChange} style={inputStyle}>
              {STAGE_ORDER.map((s) => (
                <option key={s} value={s}>
                  {STAGE_LABELS[s]}
                </option>
              ))}
            </select>
          </Field>
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 'var(--space-3)' }}>
          <Field
            label={`Probability (%)${isClosedStage ? '' : ''}`}
            error={errors.probability?.message}
          >
            <input
              {...register('probability')}
              type="number"
              min="0"
              max="100"
              step="1"
              style={{
                ...inputStyle,
                background: isClosedStage ? 'rgba(7,59,76,0.05)' : undefined,
              }}
              disabled={isClosedStage}
              onChange={handleProbChange}
            />
          </Field>
          <Field label="Expected close date" error={errors.expected_close_date?.message}>
            <input {...register('expected_close_date')} type="date" style={inputStyle} />
          </Field>
        </div>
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
        <Field label="Contact" error={errors.contact_id?.message}>
          <select {...register('contact_id')} style={inputStyle}>
            <option value="">— none —</option>
            {orgId && sortedContacts.some((c) => c.organization_id === orgId) && (
              <optgroup label="This organization">
                {sortedContacts
                  .filter((c) => c.organization_id === orgId)
                  .map((c) => (
                    <option key={c.id} value={String(c.id)}>
                      {c.name}
                    </option>
                  ))}
              </optgroup>
            )}
            <optgroup label={orgId ? 'Other contacts' : 'All contacts'}>
              {sortedContacts
                .filter((c) => !orgId || c.organization_id !== orgId)
                .map((c) => (
                  <option key={c.id} value={String(c.id)}>
                    {c.name}
                  </option>
                ))}
            </optgroup>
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
