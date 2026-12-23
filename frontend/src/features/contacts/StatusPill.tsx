import React from 'react'
import type { ContactStatus } from './types'

const STATUS_LABEL: Record<ContactStatus, string> = {
  lead: 'Lead',
  qualified: 'Qualified',
  customer: 'Customer',
}

const STATUS_COLORS: Record<ContactStatus, { bg: string; color: string }> = {
  lead: { bg: 'rgba(7,59,76,0.08)', color: 'rgba(7,59,76,0.7)' },
  qualified: { bg: 'rgba(39,174,96,0.12)', color: '#1e8449' },
  customer: { bg: 'rgba(22,124,101,0.12)', color: 'var(--color-primary-dark)' },
}

export function StatusPill({ status }: { status: ContactStatus }) {
  const { bg, color } = STATUS_COLORS[status] ?? STATUS_COLORS.lead
  return (
    <span
      style={{
        display: 'inline-block',
        padding: '2px 8px',
        borderRadius: 'var(--radius-full)',
        background: bg,
        color,
        fontSize: 'var(--text-xs)',
        fontWeight: 600,
      }}
    >
      {STATUS_LABEL[status] ?? status}
    </span>
  )
}
