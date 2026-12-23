import React, { useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { createColumnHelper } from '@tanstack/react-table'
import { Plus } from 'lucide-react'
import { PageHeader } from '@/components/PageHeader'
import { Panel } from '@/components/Panel'
import { DataTable } from '@/components/DataTable'
import { ConfirmDelete } from '@/components/ConfirmDelete'
import { Button } from '@/components/Button'
import { formatDate, website } from '@/lib/format'
import {
  useOrganizations,
  useCreateOrganization,
  useUpdateOrganization,
  useDeleteOrganization,
} from './api'
import { OrganizationForm } from './OrganizationForm'
import type { Organization, OrganizationInput } from './types'

const col = createColumnHelper<Organization>()
const columns = [
  col.accessor('name', { header: 'Name' }),
  col.accessor('industry', {
    header: 'Industry',
    cell: (info) => info.getValue() ?? '—',
  }),
  col.accessor('website', {
    header: 'Website',
    cell: (info) => {
      const v = info.getValue()
      return v ? (
        <a
          href={website(v)}
          target="_blank"
          rel="noreferrer"
          onClick={(e) => e.stopPropagation()}
          style={{ color: 'var(--color-primary-dark)' }}
        >
          {v}
        </a>
      ) : (
        '—'
      )
    },
  }),
  col.accessor('created_at', {
    header: 'Created',
    cell: (info) => formatDate(info.getValue()),
  }),
]

export default function OrganizationsPage() {
  const navigate = useNavigate()
  const [searchParams, setSearchParams] = useSearchParams()
  const q = searchParams.get('q') ?? ''
  const { data = [], isLoading } = useOrganizations()
  const deleteMut = useDeleteOrganization()
  const [editing, setEditing] = useState<Organization | null>(null)
  const [deleting, setDeleting] = useState<Organization | null>(null)
  const [formOpen, setFormOpen] = useState(false)

  function openCreate() {
    setEditing(null)
    setFormOpen(true)
  }
  function openEdit(org: Organization) {
    setEditing(org)
    setFormOpen(true)
  }

  return (
    <div>
      <PageHeader
        title="Organizations"
        action={
          <Button onClick={openCreate}>
            <Plus size={16} />
            New organization
          </Button>
        }
      />
      <Panel>
        <div style={{ marginBottom: 'var(--space-3)' }}>
          <input
            value={q}
            onChange={(e) => setSearchParams(e.target.value ? { q: e.target.value } : {})}
            placeholder="Search organizations…"
            style={{
              padding: '8px 12px',
              border: '1px solid rgba(7,59,76,0.15)',
              borderRadius: 'var(--radius-md)',
              fontSize: 'var(--text-sm)',
              width: 280,
              background: 'var(--color-surface)',
              color: 'var(--color-ink)',
            }}
          />
        </div>
        <DataTable
          data={data}
          columns={columns}
          isLoading={isLoading}
          searchQuery={q}
          onRowClick={(row) => navigate(`/organizations/${row.id}`)}
          onEdit={openEdit}
          onDelete={setDeleting}
          emptyTitle="No organizations yet"
          emptyDescription="Add your first organization to get started."
        />
      </Panel>

      <OrgFormModal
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
        title="Delete organization"
        description={`Delete "${deleting?.name}"? Their contacts and deals will keep their organization link removed.`}
        isDeleting={deleteMut.isPending}
      />
    </div>
  )
}

function OrgFormModal({
  open,
  onClose,
  initial,
}: {
  open: boolean
  onClose: () => void
  initial?: Organization
}) {
  const createMut = useCreateOrganization()
  const updateMut = useUpdateOrganization(initial?.id ?? 0)
  const mut = initial ? updateMut : createMut

  function handleSubmit(values: OrganizationInput) {
    mut.mutate(values, { onSuccess: () => onClose() })
  }

  return (
    <OrganizationForm
      open={open}
      onClose={onClose}
      onSubmit={handleSubmit}
      initial={initial}
      isPending={mut.isPending}
    />
  )
}
