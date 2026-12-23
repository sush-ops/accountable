import React from 'react'
import { ArrowLeft, Pencil, Trash2 } from 'lucide-react'
import { Button } from './Button'

interface RecordHeaderProps {
  title: string
  subtitle?: string
  onBack?: () => void
  onEdit?: () => void
  onDelete?: () => void
}

export function RecordHeader({ title, subtitle, onBack, onEdit, onDelete }: RecordHeaderProps) {
  return (
    <div
      style={{
        display: 'flex',
        alignItems: 'flex-start',
        gap: 'var(--space-3)',
        marginBottom: 'var(--space-5)',
      }}
    >
      {onBack && (
        <Button variant="icon" onClick={onBack} aria-label="Back" style={{ marginTop: 2 }}>
          <ArrowLeft size={18} />
        </Button>
      )}
      <div style={{ flex: 1, minWidth: 0 }}>
        <h1
          style={{
            fontSize: 'var(--text-2xl)',
            fontWeight: 700,
            color: 'var(--color-midnight)',
            margin: 0,
            lineHeight: 1.2,
          }}
        >
          {title}
        </h1>
        {subtitle && (
          <p
            style={{
              fontSize: 'var(--text-sm)',
              color: 'rgba(7,59,76,0.6)',
              margin: '4px 0 0',
            }}
          >
            {subtitle}
          </p>
        )}
      </div>
      {(onEdit || onDelete) && (
        <div style={{ display: 'flex', gap: 'var(--space-1)', flexShrink: 0 }}>
          {onEdit && (
            <Button variant="ghost" onClick={onEdit}>
              <Pencil size={14} style={{ marginRight: 4 }} />
              Edit
            </Button>
          )}
          {onDelete && (
            <Button variant="ghost" onClick={onDelete} style={{ color: 'var(--color-alert)' }}>
              <Trash2 size={14} style={{ marginRight: 4 }} />
              Delete
            </Button>
          )}
        </div>
      )}
    </div>
  )
}
