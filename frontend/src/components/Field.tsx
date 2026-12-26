import React from 'react'

interface FieldProps {
  label: string
  error?: string
  required?: boolean
  children: React.ReactNode
}

export function Field({ label, error, required, children }: FieldProps) {
  return (
    <div style={{ marginBottom: 'var(--space-4)' }}>
      <label
        style={{
          display: 'block',
          fontWeight: 600,
          fontSize: 'var(--text-sm)',
          marginBottom: 6,
          color: 'var(--color-ink)',
        }}
      >
        {label}
        {required && <span style={{ color: 'var(--color-alert)', marginLeft: 2 }}>*</span>}
      </label>
      {children}
      {error && (
        <p style={{ color: 'var(--color-alert)', fontSize: 'var(--text-xs)', marginTop: 4 }}>
          {error}
        </p>
      )}
    </div>
  )
}

export const inputStyle: React.CSSProperties = {
  width: '100%',
  padding: '8px 12px',
  border: '1px solid var(--input-border)',
  borderRadius: 'var(--radius-md)',
  background: 'var(--color-surface)',
  fontSize: 'var(--text-base)',
  color: 'var(--color-ink)',
  outline: 'none',
}
