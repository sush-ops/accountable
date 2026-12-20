import { useEffect, useState } from 'react'

export function NoServerBanner() {
  const [show, setShow] = useState(false)

  useEffect(() => {
    let timer: ReturnType<typeof setInterval>

    const check = async () => {
      try {
        const r = await fetch('/api/meta', { signal: AbortSignal.timeout(4000) })
        if (r.ok) {
          setShow(false)
        } else {
          setShow(true)
        }
      } catch {
        setShow(true)
      }
    }

    check()
    timer = setInterval(check, 5000)
    return () => clearInterval(timer)
  }, [])

  if (!show) return null

  return (
    <div
      role="alert"
      style={{
        position: 'fixed',
        top: 0,
        left: 0,
        right: 0,
        zIndex: 9999,
        background: 'var(--color-alert)',
        color: '#fff',
        textAlign: 'center',
        padding: '10px 16px',
        fontWeight: 600,
        fontSize: 'var(--text-sm)',
      }}
    >
      Cannot reach the API server — make sure <code>npm run dev</code> is running.
    </div>
  )
}
