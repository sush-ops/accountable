import React from 'react'

interface PanelProps {
  children: React.ReactNode
  style?: React.CSSProperties
  className?: string
}

export function Panel({ children, style, className }: PanelProps) {
  return (
    <div
      className={className}
      style={{
        background: 'var(--color-surface)',
        borderRadius: 'var(--radius-lg)',
        boxShadow: 'var(--shadow-card)',
        padding: 'var(--space-6)',
        ...style,
      }}
    >
      {children}
    </div>
  )
}
