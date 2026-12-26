import React from 'react'
import type { ContactStatus } from './types'

const STATUS_LABEL: Record<ContactStatus, string> = {
  lead: 'Lead',
  qualified: 'Qualified',
  customer: 'Customer',
}

const STATUS_COLORS: Record<ContactStatus, { bg: string; color: string }> = {
  lead: { bg: 'var(--status-lead-bg)', color: 'var(--status-lead-color)' },
  qualified: { bg: 'var(--status-qualified-bg)', color: 'var(--status-qualified-color)' },
  customer: { bg: 'var(--status-customer-bg)', color: 'var(--status-customer-color)' },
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
