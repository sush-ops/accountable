import React from 'react'

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'destructive' | 'ghost' | 'icon'
  size?: 'sm' | 'md'
  children: React.ReactNode
}

export function Button({
  variant = 'primary',
  size = 'md',
  children,
  style,
  ...props
}: ButtonProps) {
  const base: React.CSSProperties = {
    display: 'inline-flex',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    borderRadius: 'var(--radius-md)',
    fontWeight: 600,
    fontSize: size === 'sm' ? 'var(--text-sm)' : 'var(--text-base)',
    padding: size === 'sm' ? '6px 12px' : '8px 16px',
    border: 'none',
    cursor: 'pointer',
    transition: 'opacity 0.15s',
  }

  const variants: Record<string, React.CSSProperties> = {
    primary: { background: 'var(--color-primary)', color: 'var(--color-ink)' },
    destructive: { background: 'var(--color-alert)', color: '#fff' },
    ghost: {
      background: 'transparent',
      color: 'var(--color-ink)',
      border: '1px solid var(--input-border)',
    },
    icon: {
      background: 'transparent',
      color: 'var(--icon-color)',
      padding: '6px',
      borderRadius: 'var(--radius-sm)',
    },
  }

  return (
    <button style={{ ...base, ...variants[variant], ...style }} {...props}>
      {children}
    </button>
  )
}
