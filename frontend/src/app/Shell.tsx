import { NavLink } from 'react-router-dom'
import { LayoutDashboard, Building2, Users, Briefcase, KanbanSquare, Moon, Sun } from 'lucide-react'
import { useTheme } from '@/lib/theme'

const NAV_OVERVIEW = [
  { to: '/', icon: LayoutDashboard, label: 'Dashboard' },
  { to: '/pipeline', icon: KanbanSquare, label: 'Pipeline' },
]

const NAV_RECORDS = [
  { to: '/organizations', icon: Building2, label: 'Organizations' },
  { to: '/contacts', icon: Users, label: 'Contacts' },
  { to: '/deals', icon: Briefcase, label: 'Deals' },
]

function NavItem({
  to,
  icon: Icon,
  label,
}: {
  to: string
  icon: React.ElementType
  label: string
}) {
  return (
    <NavLink
      to={to}
      end={to === '/'}
      style={({ isActive }) => ({
        display: 'flex',
        alignItems: 'center',
        gap: 10,
        padding: '9px 20px',
        fontSize: 13,
        fontWeight: isActive ? 600 : 500,
        color: isActive ? 'var(--color-primary-dark)' : 'var(--color-ink)',
        textDecoration: 'none',
        position: 'relative',
        background: isActive
          ? 'linear-gradient(90deg, rgba(6,214,160,.08), transparent)'
          : 'transparent',
        borderLeft: isActive ? '3px solid var(--color-primary)' : '3px solid transparent',
        transition: 'background 0.12s, color 0.12s',
      })}
    >
      {({ isActive }) => (
        <>
          <Icon size={15} style={{ opacity: isActive ? 1 : 0.45, flexShrink: 0 }} />
          <span>{label}</span>
        </>
      )}
    </NavLink>
  )
}

export function Shell({ children }: { children: React.ReactNode }) {
  const { theme, toggleTheme } = useTheme()
  return (
    <div style={{ display: 'flex', height: '100%', width: '100%' }}>
      <nav
        style={{
          width: 200,
          minWidth: 200,
          background: 'var(--color-surface)',
          borderRight: '1px solid var(--color-mist)',
          display: 'flex',
          flexDirection: 'column',
          position: 'sticky',
          top: 0,
          height: '100vh',
          flexShrink: 0,
        }}
      >
        {/* Logo */}
        <div
          style={{
            padding: '24px 20px 20px',
            borderBottom: '1px solid var(--color-bg)',
          }}
        >
          <div
            style={{
              fontSize: 19,
              fontWeight: 700,
              letterSpacing: '-0.3px',
              color: 'var(--color-ink)',
            }}
          >
            Account<span style={{ color: 'var(--color-primary)' }}>able</span>
          </div>
          <div
            style={{
              fontFamily: 'var(--font-serif)',
              fontStyle: 'italic',
              fontSize: 11,
              color: 'var(--color-ink)',
              opacity: 0.35,
              marginTop: 3,
            }}
          >
            Your sales, in one place.
          </div>
        </div>

        {/* Nav */}
        <div style={{ flex: 1, overflowY: 'auto', padding: '14px 0' }}>
          <div
            style={{
              fontSize: 10,
              fontWeight: 700,
              textTransform: 'uppercase',
              letterSpacing: '0.08em',
              color: 'var(--color-ink)',
              opacity: 0.3,
              padding: '8px 20px 4px',
            }}
          >
            Overview
          </div>
          {NAV_OVERVIEW.map((item) => (
            <NavItem key={item.to} {...item} />
          ))}

          <div style={{ height: 1, background: 'var(--color-bg)', margin: '8px 20px' }} />

          <div
            style={{
              fontSize: 10,
              fontWeight: 700,
              textTransform: 'uppercase',
              letterSpacing: '0.08em',
              color: 'var(--color-ink)',
              opacity: 0.3,
              padding: '8px 20px 4px',
            }}
          >
            Records
          </div>
          {NAV_RECORDS.map((item) => (
            <NavItem key={item.to} {...item} />
          ))}
        </div>

        {/* Footer */}
        <div
          style={{
            padding: '16px 20px',
            borderTop: '1px solid var(--color-bg)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
          }}
        >
          <div style={{ fontFamily: 'var(--font-mono)', fontSize: 11, opacity: 0.3 }}>
            v0.1.0 · MVP
          </div>
          <button
            onClick={toggleTheme}
            aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
            style={{
              background: 'transparent',
              border: 'none',
              cursor: 'pointer',
              padding: 4,
              display: 'flex',
              alignItems: 'center',
              color: 'var(--color-ink)',
              opacity: 0.45,
              borderRadius: 4,
            }}
          >
            {theme === 'dark' ? <Sun size={14} /> : <Moon size={14} />}
          </button>
        </div>
      </nav>

      <main style={{ flex: 1, overflow: 'auto', padding: 'var(--space-6)' }}>{children}</main>
    </div>
  )
}
