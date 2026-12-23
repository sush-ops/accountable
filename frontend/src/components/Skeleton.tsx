interface SkeletonProps {
  width?: string | number
  height?: string | number
  style?: React.CSSProperties
}

export function Skeleton({ width = '100%', height = 20, style }: SkeletonProps) {
  return (
    <div
      style={{
        width,
        height,
        background:
          'linear-gradient(90deg, rgba(7,59,76,0.06) 25%, rgba(7,59,76,0.1) 50%, rgba(7,59,76,0.06) 75%)',
        backgroundSize: '200% 100%',
        borderRadius: 'var(--radius-sm)',
        animation: 'skeleton-pulse 1.5s ease infinite',
        ...style,
      }}
    />
  )
}

export function SkeletonRows({ count = 5 }: { count?: number }) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-3)' }}>
      {Array.from({ length: count }).map((_, i) => (
        <Skeleton key={i} height={40} />
      ))}
    </div>
  )
}
