import React, { useState } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { Panel } from '@/components/Panel'
import { RecordHeader } from '@/components/RecordHeader'
import { ConfirmDelete } from '@/components/ConfirmDelete'
import { Skeleton } from '@/components/Skeleton'
import { money, formatDate, percent } from '@/lib/format'
import { useDeal, useUpdateDeal, useDeleteDeal } from './api'
import { DealForm } from './DealForm'
import { StagePill } from './StagePill'
import { LateBadge } from './LateBadge'
import { isLate } from './stages'
import { useToday } from '@/lib/meta'
import type { DealInput } from './types'

export default function DealPage() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const dealId = Number(id)
  const { data: deal, isLoading } = useDeal(dealId)
  const updateMut = useUpdateDeal(dealId)
  const deleteMut = useDeleteDeal()
  const today = useToday()
  const [editOpen, setEditOpen] = useState(false)
  const [deleteOpen, setDeleteOpen] = useState(false)

  if (isLoading) return <Skeleton />
  if (!deal) return <div style={{ padding: 'var(--space-5)' }}>Deal not found.</div>

  const late = today ? isLate(deal.stage, deal.expected_close_date, today) : false

  function handleEdit(values: DealInput) {
    updateMut.mutate(values, { onSuccess: () => setEditOpen(false) })
  }

  return (
    <div>
      <RecordHeader
        title={deal.name}
        subtitle={deal.organization_name ?? undefined}
        onBack={() => navigate('/deals')}
        onEdit={() => setEditOpen(true)}
        onDelete={() => setDeleteOpen(true)}
      />

      <Panel>
        <dl
          style={{ display: 'grid', gridTemplateColumns: '160px 1fr', rowGap: 12, columnGap: 16 }}
        >
          <dt style={{ fontWeight: 600, fontSize: 'var(--text-sm)', color: 'rgba(7,59,76,0.6)' }}>
            Stage
          </dt>
          <dd style={{ margin: 0, display: 'flex', gap: 8, alignItems: 'center' }}>
            <StagePill stage={deal.stage} />
            {late && <LateBadge />}
          </dd>
          <dt style={{ fontWeight: 600, fontSize: 'var(--text-sm)', color: 'rgba(7,59,76,0.6)' }}>
            Value
          </dt>
          <dd style={{ margin: 0 }}>{money(deal.value)}</dd>
          <dt style={{ fontWeight: 600, fontSize: 'var(--text-sm)', color: 'rgba(7,59,76,0.6)' }}>
            Probability
          </dt>
          <dd style={{ margin: 0 }}>
            {percent(deal.probability)}
            {deal.probability_overridden && (
              <span
                style={{ fontSize: 'var(--text-xs)', color: 'rgba(7,59,76,0.5)', marginLeft: 6 }}
              >
                (set by hand)
              </span>
            )}
          </dd>
          <dt style={{ fontWeight: 600, fontSize: 'var(--text-sm)', color: 'rgba(7,59,76,0.6)' }}>
            Close date
          </dt>
          <dd style={{ margin: 0 }}>
            {deal.expected_close_date ? formatDate(deal.expected_close_date) : '—'}
          </dd>
          <dt style={{ fontWeight: 600, fontSize: 'var(--text-sm)', color: 'rgba(7,59,76,0.6)' }}>
            Contact
          </dt>
          <dd style={{ margin: 0 }}>{deal.contact_name ?? '—'}</dd>
          <dt style={{ fontWeight: 600, fontSize: 'var(--text-sm)', color: 'rgba(7,59,76,0.6)' }}>
            Created
          </dt>
          <dd style={{ margin: 0 }}>{formatDate(deal.created_at)}</dd>
          {deal.notes && (
            <>
              <dt
                style={{ fontWeight: 600, fontSize: 'var(--text-sm)', color: 'rgba(7,59,76,0.6)' }}
              >
                Notes
              </dt>
              <dd style={{ margin: 0, whiteSpace: 'pre-wrap' }}>{deal.notes}</dd>
            </>
          )}
        </dl>
      </Panel>

      <DealForm
        open={editOpen}
        onClose={() => setEditOpen(false)}
        onSubmit={handleEdit}
        initial={deal}
        isPending={updateMut.isPending}
      />

      <ConfirmDelete
        open={deleteOpen}
        onClose={() => setDeleteOpen(false)}
        onConfirm={() => {
          deleteMut.mutate(dealId, { onSuccess: () => navigate('/deals') })
        }}
        title="Delete deal"
        description={`Delete "${deal.name}"? Their activities will also be removed.`}
        isDeleting={deleteMut.isPending}
      />
    </div>
  )
}
