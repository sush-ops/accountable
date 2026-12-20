import React, { useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { createColumnHelper } from '@tanstack/react-table'
import { Plus } from 'lucide-react'
import { PageHeader } from '@/components/PageHeader'
import { Panel } from '@/components/Panel'
import { DataTable } from '@/components/DataTable'
import { ConfirmDelete } from '@/components/ConfirmDelete'
import { Button } from '@/components/Button'
import { money, formatDate, percent } from '@/lib/format'
import { useToday } from '@/lib/meta'
import { isLate } from './stages'
import { useDeals, useCreateDeal, useUpdateDeal, useDeleteDeal } from './api'
import { DealForm } from './DealForm'
import { StagePill } from './StagePill'
import { LateBadge } from './LateBadge'
import type { Deal, DealInput } from './types'

const col = createColumnHelper<Deal>()
const columns = [
  col.accessor('name', { header: 'Name' }),
  col.accessor('organization_name', {
    header: 'Organization',
    cell: info => info.getValue() ?? '—',
  }),
  col.accessor('value', {
    header: 'Value',
    cell: info => money(info.getValue()),
  }),
  col.accessor('stage', {
    header: 'Stage',
    cell: info => <StagePill stage={info.getValue()} />,
  }),
  col.accessor('probability', {
    header: 'Probability',
    cell: info => percent(info.getValue()),
  }),
  col.accessor('expected_close_date', {
    header: 'Close date',
    cell: info => info.getValue() ? formatDate(info.getValue()!) : '—',
  }),
]

export default function DealsPage() {
  const navigate = useNavigate()
  const [searchParams, setSearchParams] = useSearchParams()
  const q = searchParams.get('q') ?? ''
  const { data = [], isLoading } = useDeals()
  const deleteMut = useDeleteDeal()
  const today = useToday()
  const [editing, setEditing] = useState<Deal | null>(null)
  const [deleting, setDeleting] = useState<Deal | null>(null)
  const [formOpen, setFormOpen] = useState(false)

  function openCreate() { setEditing(null); setFormOpen(true) }
  function openEdit(d: Deal) { setEditing(d); setFormOpen(true) }

  function rowStyle(row: Deal): React.CSSProperties {
    if (today && isLate(row.stage, row.expected_close_date, today)) {
      return { background: 'rgba(192,57,43,0.04)' }
    }
    return {}
  }

  return (
    <div>
      <PageHeader
        title="Deals"
        action={<Button onClick={openCreate}><Plus size={16} />New deal</Button>}
      />
      <Panel>
        <div style={{ marginBottom: 'var(--space-3)' }}>
          <input
            value={q}
            onChange={e => setSearchParams(e.target.value ? { q: e.target.value } : {})}
            placeholder="Search deals…"
            style={{
              padding: '8px 12px', border: '1px solid rgba(7,59,76,0.15)',
              borderRadius: 'var(--radius-md)', fontSize: 'var(--text-sm)',
              width: 280, background: 'var(--color-surface)', color: 'var(--color-ink)',
            }}
          />
        </div>
        <DataTable
          data={data}
          columns={columns}
          isLoading={isLoading}
          searchQuery={q}
          onRowClick={row => navigate(`/deals/${row.id}`)}
          onEdit={openEdit}
          onDelete={setDeleting}
          emptyTitle="No deals yet"
          emptyDescription="Add your first deal to get started."
        />
      </Panel>

      <DealFormModal
        open={formOpen}
        onClose={() => setFormOpen(false)}
        initial={editing ?? undefined}
      />

      <ConfirmDelete
        open={!!deleting}
        onClose={() => setDeleting(null)}
        onConfirm={() => {
          if (deleting) deleteMut.mutate(deleting.id, { onSuccess: () => setDeleting(null) })
        }}
        title="Delete deal"
        description={`Delete "${deleting?.name}"? Their activities will also be removed.`}
        isDeleting={deleteMut.isPending}
      />
    </div>
  )
}

function DealFormModal({ open, onClose, initial }: { open: boolean; onClose: () => void; initial?: Deal }) {
  const createMut = useCreateDeal()
  const updateMut = useUpdateDeal(initial?.id ?? 0)
  const mut = initial ? updateMut : createMut

  function handleSubmit(values: DealInput) {
    mut.mutate(values, { onSuccess: () => onClose() })
  }

  return (
    <DealForm
      open={open}
      onClose={onClose}
      onSubmit={handleSubmit}
      initial={initial}
      isPending={mut.isPending}
    />
  )
}
