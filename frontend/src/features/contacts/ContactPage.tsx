import React, { useState } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { Panel } from '@/components/Panel'
import { RecordHeader } from '@/components/RecordHeader'
import { ConfirmDelete } from '@/components/ConfirmDelete'
import { Skeleton } from '@/components/Skeleton'
import { formatDate } from '@/lib/format'
import { useContact, useUpdateContact, useDeleteContact } from './api'
import { ContactForm } from './ContactForm'
import { StatusPill } from './StatusPill'
import type { ContactInput } from './types'

export default function ContactPage() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const contactId = Number(id)
  const { data: contact, isLoading } = useContact(contactId)
  const updateMut = useUpdateContact(contactId)
  const deleteMut = useDeleteContact()
  const [editOpen, setEditOpen] = useState(false)
  const [deleteOpen, setDeleteOpen] = useState(false)

  if (isLoading) return <Skeleton />
  if (!contact) return <div style={{ padding: 'var(--space-5)' }}>Contact not found.</div>

  function handleEdit(values: ContactInput) {
    updateMut.mutate(values, { onSuccess: () => setEditOpen(false) })
  }

  return (
    <div>
      <RecordHeader
        title={contact.name}
        subtitle={contact.organization_name ?? undefined}
        onBack={() => navigate('/contacts')}
        onEdit={() => setEditOpen(true)}
        onDelete={() => setDeleteOpen(true)}
      />

      <Panel>
        <dl
          style={{ display: 'grid', gridTemplateColumns: '160px 1fr', rowGap: 12, columnGap: 16 }}
        >
          <dt style={{ fontWeight: 600, fontSize: 'var(--text-sm)', color: 'rgba(7,59,76,0.6)' }}>
            Status
          </dt>
          <dd style={{ margin: 0 }}>
            <StatusPill status={contact.status} />
          </dd>
          <dt style={{ fontWeight: 600, fontSize: 'var(--text-sm)', color: 'rgba(7,59,76,0.6)' }}>
            Email
          </dt>
          <dd style={{ margin: 0 }}>
            {contact.email ? (
              <a href={`mailto:${contact.email}`} style={{ color: 'var(--color-primary-dark)' }}>
                {contact.email}
              </a>
            ) : (
              '—'
            )}
          </dd>
          <dt style={{ fontWeight: 600, fontSize: 'var(--text-sm)', color: 'rgba(7,59,76,0.6)' }}>
            Phone
          </dt>
          <dd style={{ margin: 0 }}>{contact.phone ?? '—'}</dd>
          <dt style={{ fontWeight: 600, fontSize: 'var(--text-sm)', color: 'rgba(7,59,76,0.6)' }}>
            Organization
          </dt>
          <dd style={{ margin: 0 }}>{contact.organization_name ?? '—'}</dd>
          <dt style={{ fontWeight: 600, fontSize: 'var(--text-sm)', color: 'rgba(7,59,76,0.6)' }}>
            Created
          </dt>
          <dd style={{ margin: 0 }}>{formatDate(contact.created_at)}</dd>
          {contact.notes && (
            <>
              <dt
                style={{ fontWeight: 600, fontSize: 'var(--text-sm)', color: 'rgba(7,59,76,0.6)' }}
              >
                Notes
              </dt>
              <dd style={{ margin: 0, whiteSpace: 'pre-wrap' }}>{contact.notes}</dd>
            </>
          )}
        </dl>
      </Panel>

      <ContactForm
        open={editOpen}
        onClose={() => setEditOpen(false)}
        onSubmit={handleEdit}
        initial={contact}
        isPending={updateMut.isPending}
      />

      <ConfirmDelete
        open={deleteOpen}
        onClose={() => setDeleteOpen(false)}
        onConfirm={() => {
          deleteMut.mutate(contactId, { onSuccess: () => navigate('/contacts') })
        }}
        title="Delete contact"
        description={`Delete "${contact.name}"? Their activities will also be removed.`}
        isDeleting={deleteMut.isPending}
      />
    </div>
  )
}
