import React from 'react'
import { AlertCircle } from 'lucide-react'

export function LateBadge() {
  return (
    <span
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: 4,
        padding: '2px 8px',
        borderRadius: 'var(--radius-full)',
        background: 'rgba(192,57,43,0.1)',
        color: 'var(--color-alert)',
        fontSize: 'var(--text-xs)',
        fontWeight: 600,
      }}
    >
      <AlertCircle size={10} />
      Late
    </span>
  )
}
