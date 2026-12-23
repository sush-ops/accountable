import React from 'react'

interface EmptyStateProps {
  title: string
  description?: string
  action?: React.ReactNode
}

export function EmptyState({ title, description, action }: EmptyStateProps) {
  return (
    <div
      style={{
        textAlign: 'center',
        padding: 'var(--space-12) var(--space-6)',
        color: 'rgba(7,59,76,0.5)',
      }}
    >
      <p style={{ fontWeight: 600, fontSize: 'var(--text-lg)', color: 'var(--color-ink)' }}>
        {title}
      </p>
      {description && (
        <p style={{ marginTop: 'var(--space-2)', fontSize: 'var(--text-sm)' }}>{description}</p>
      )}
      {action && <div style={{ marginTop: 'var(--space-5)' }}>{action}</div>}
    </div>
  )
}
