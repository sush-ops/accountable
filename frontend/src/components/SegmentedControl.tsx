interface Option<T extends string = string> {
  value: T
  label: string
  count?: number
}

interface SegmentedControlProps<T extends string> {
  options: Option<T>[]
  value: T
  onChange: (value: T) => void
}

export function SegmentedControl<T extends string>({
  options,
  value,
  onChange,
}: SegmentedControlProps<T>) {
  return (
    <div
      style={{
        display: 'inline-flex',
        background: 'rgba(7,59,76,0.06)',
        borderRadius: 'var(--radius-md)',
        padding: 3,
        gap: 2,
      }}
    >
      {options.map((opt) => (
        <button
          key={opt.value}
          onClick={() => onChange(opt.value)}
          style={{
            padding: '5px 12px',
            border: 'none',
            borderRadius: 6,
            fontWeight: 600,
            fontSize: 'var(--text-sm)',
            cursor: 'pointer',
            transition: 'all 0.15s',
            background: value === opt.value ? 'var(--color-surface)' : 'transparent',
            color: value === opt.value ? 'var(--color-ink)' : 'rgba(7,59,76,0.6)',
            boxShadow: value === opt.value ? 'var(--shadow-card)' : 'none',
          }}
        >
          {opt.label}
          {opt.count !== undefined && (
            <span
              style={{
                marginLeft: 6,
                background: value === opt.value ? 'var(--color-primary)' : 'rgba(7,59,76,0.12)',
                color: value === opt.value ? 'var(--color-ink)' : 'rgba(7,59,76,0.6)',
                borderRadius: 99,
                padding: '1px 6px',
                fontSize: 11,
              }}
            >
              {opt.count}
            </span>
          )}
        </button>
      ))}
    </div>
  )
}
