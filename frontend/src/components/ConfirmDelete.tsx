import React from 'react'
import { Dialog } from './Dialog'
import { Button } from './Button'

interface ConfirmDeleteProps {
  open: boolean
  onClose: () => void
  onConfirm: () => void
  title?: string
  description?: string
  isDeleting?: boolean
}

export function ConfirmDelete({
  open,
  onClose,
  onConfirm,
  title = 'Delete record',
  description = 'This action cannot be undone.',
  isDeleting,
}: ConfirmDeleteProps) {
  return (
    <Dialog open={open} onClose={onClose} title={title}>
      <p style={{ color: 'rgba(7,59,76,0.7)', marginBottom: 'var(--space-5)' }}>
        {description}
      </p>
      <div style={{ display: 'flex', gap: 'var(--space-2)', justifyContent: 'flex-end' }}>
        <Button variant="ghost" onClick={onClose} disabled={isDeleting}>
          Cancel
        </Button>
        <Button variant="destructive" onClick={onConfirm} disabled={isDeleting}>
          {isDeleting ? 'Deleting…' : 'Delete'}
        </Button>
      </div>
    </Dialog>
  )
}
