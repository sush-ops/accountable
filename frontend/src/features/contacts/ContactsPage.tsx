import React, { useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { createColumnHelper } from '@tanstack/react-table'
import { Plus } from 'lucide-react'
import { PageHeader } from '@/components/PageHeader'
import { Panel } from '@/components/Panel'
import { DataTable } from '@/components/DataTable'
import { ConfirmDelete } from '@/components/ConfirmDelete'
import { SegmentedControl } from '@/components/SegmentedControl'
import { Button } from '@/components/Button'
import { formatDate } from '@/lib/format'
import { useContacts, useCreateContact, useUpdateContact, useDeleteContact } from './api'
import { ContactForm } from './ContactForm'
import { StatusPill } from './StatusPill'
import type { Contact, ContactInput, ContactStatus } from './types'

type StatusFilter = 'all' | ContactStatus

const col = createColumnHelper<Contact>()
const columns = [
  col.accessor('name', { header: 'Name' }),
  col.accessor('organization_name', {
    header: 'Organization',
    cell: (info) => info.getValue() ?? '—',
  }),
  col.accessor('email', {
    header: 'Email',
    cell: (info) => info.getValue() ?? '—',
  }),
  col.accessor('status', {
    header: 'Status',
    cell: (info) => <StatusPill status={info.getValue() as ContactStatus} />,
  }),
  col.accessor('created_at', {
    header: 'Created',
    cell: (info) => formatDate(info.getValue()),
  }),
]

export default function ContactsPage() {
  const navigate = useNavigate()
  const [searchParams, setSearchParams] = useSearchParams()
  const q = searchParams.get('q') ?? ''
  const statusFilter = (searchParams.get('status') ?? 'all') as StatusFilter

  const { data: all = [], isLoading } = useContacts()
  const deleteMut = useDeleteContact()
  const [editing, setEditing] = useState<Contact | null>(null)
  const [deleting, setDeleting] = useState<Contact | null>(null)
  const [formOpen, setFormOpen] = useState(false)

  const filtered = statusFilter === 'all' ? all : all.filter((c) => c.status === statusFilter)

  const counts = {
    all: all.length,
    lead: all.filter((c) => c.status === 'lead').length,
    qualified: all.filter((c) => c.status === 'qualified').length,
    customer: all.filter((c) => c.status === 'customer').length,
  }

  function setStatus(s: StatusFilter) {
    const params: Record<string, string> = {}
    if (q) params.q = q
    if (s !== 'all') params.status = s
    setSearchParams(params)
  }

  function openCreate() {
    setEditing(null)
    setFormOpen(true)
  }
  function openEdit(c: Contact) {
    setEditing(c)
    setFormOpen(true)
  }

  return (
    <div>
      <PageHeader
        title="Contacts"
        action={
          <Button onClick={openCreate}>
            <Plus size={16} />
            New contact
          </Button>
        }
      />

      <div style={{ marginBottom: 'var(--space-3)' }}>
        <SegmentedControl
          options={[
            { value: 'all', label: 'All', count: counts.all },
            { value: 'lead', label: 'Leads', count: counts.lead },
            { value: 'qualified', label: 'Qualified', count: counts.qualified },
            { value: 'customer', label: 'Customers', count: counts.customer },
          ]}
          value={statusFilter}
          onChange={(v) => setStatus(v as StatusFilter)}
        />
      </div>

      <Panel>
        <div style={{ marginBottom: 'var(--space-3)' }}>
          <input
            value={q}
            onChange={(e) => {
              const params: Record<string, string> = {}
              if (e.target.value) params.q = e.target.value
              if (statusFilter !== 'all') params.status = statusFilter
              setSearchParams(params)
            }}
            placeholder="Search contacts…"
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
          data={filtered}
          columns={columns}
          isLoading={isLoading}
          searchQuery={q}
          onRowClick={(row) => navigate(`/contacts/${row.id}`)}
          onEdit={openEdit}
          onDelete={setDeleting}
          emptyTitle="No contacts"
          emptyDescription="Add your first contact to get started."
        />
      </Panel>

      <ContactFormModal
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
        title="Delete contact"
        description={`Delete "${deleting?.name}"? Their activities will also be removed.`}
        isDeleting={deleteMut.isPending}
      />
    </div>
  )
}

function ContactFormModal({
  open,
  onClose,
  initial,
}: {
  open: boolean
  onClose: () => void
  initial?: Contact
}) {
  const createMut = useCreateContact()
  const updateMut = useUpdateContact(initial?.id ?? 0)
  const mut = initial ? updateMut : createMut

  function handleSubmit(values: ContactInput) {
    mut.mutate(values, { onSuccess: () => onClose() })
  }

  return (
    <ContactForm
      open={open}
      onClose={onClose}
      onSubmit={handleSubmit}
      initial={initial}
      isPending={mut.isPending}
    />
  )
}
