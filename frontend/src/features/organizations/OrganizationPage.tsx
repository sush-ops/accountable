import React, { useState } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { Panel } from '@/components/Panel'
import { RecordHeader } from '@/components/RecordHeader'
import { ConfirmDelete } from '@/components/ConfirmDelete'
import { Skeleton } from '@/components/Skeleton'
import { formatDate, website } from '@/lib/format'
import { useOrganization, useUpdateOrganization, useDeleteOrganization } from './api'
import { OrganizationForm } from './OrganizationForm'
import type { OrganizationInput } from './types'

export default function OrganizationPage() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const orgId = Number(id)
  const { data: org, isLoading } = useOrganization(orgId)
  const updateMut = useUpdateOrganization(orgId)
  const deleteMut = useDeleteOrganization()
  const [editOpen, setEditOpen] = useState(false)
  const [deleteOpen, setDeleteOpen] = useState(false)

  if (isLoading) return <Skeleton />
  if (!org) return <div style={{ padding: 'var(--space-5)' }}>Organization not found.</div>

  function handleEdit(values: OrganizationInput) {
    updateMut.mutate(values, { onSuccess: () => setEditOpen(false) })
  }

  return (
    <div>
      <RecordHeader
        title={org.name}
        subtitle={org.industry ?? undefined}
        onBack={() => navigate('/organizations')}
        onEdit={() => setEditOpen(true)}
        onDelete={() => setDeleteOpen(true)}
      />

      <Panel>
        <dl
          style={{ display: 'grid', gridTemplateColumns: '160px 1fr', rowGap: 12, columnGap: 16 }}
        >
          <dt style={{ fontWeight: 600, fontSize: 'var(--text-sm)', color: 'rgba(7,59,76,0.6)' }}>
            Industry
          </dt>
          <dd style={{ margin: 0 }}>{org.industry ?? '—'}</dd>
          <dt style={{ fontWeight: 600, fontSize: 'var(--text-sm)', color: 'rgba(7,59,76,0.6)' }}>
            Website
          </dt>
          <dd style={{ margin: 0 }}>
            {org.website ? (
              <a
                href={website(org.website)}
                target="_blank"
                rel="noreferrer"
                style={{ color: 'var(--color-primary-dark)' }}
              >
                {org.website}
              </a>
            ) : (
              '—'
            )}
          </dd>
          <dt style={{ fontWeight: 600, fontSize: 'var(--text-sm)', color: 'rgba(7,59,76,0.6)' }}>
            Created
          </dt>
          <dd style={{ margin: 0 }}>{formatDate(org.created_at)}</dd>
          {org.notes && (
            <>
              <dt
                style={{ fontWeight: 600, fontSize: 'var(--text-sm)', color: 'rgba(7,59,76,0.6)' }}
              >
                Notes
              </dt>
              <dd style={{ margin: 0, whiteSpace: 'pre-wrap' }}>{org.notes}</dd>
            </>
          )}
        </dl>
      </Panel>

      <OrganizationForm
        open={editOpen}
        onClose={() => setEditOpen(false)}
        onSubmit={handleEdit}
        initial={org}
        isPending={updateMut.isPending}
      />

      <ConfirmDelete
        open={deleteOpen}
        onClose={() => setDeleteOpen(false)}
        onConfirm={() => {
          deleteMut.mutate(orgId, {
            onSuccess: () => navigate('/organizations'),
          })
        }}
        title="Delete organization"
        description={`Delete "${org.name}"? This cannot be undone.`}
        isDeleting={deleteMut.isPending}
      />
    </div>
  )
}
