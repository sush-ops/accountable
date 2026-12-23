import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { render, screen } from '@testing-library/react'
import App from './App'

// NoServerBanner calls fetch on mount; stub it so the async state update
// doesn't escape act() and produce a warning.
beforeEach(() => {
  vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ ok: true }))
})

afterEach(() => {
  vi.unstubAllGlobals()
})

describe('App', () => {
  it('renders shell navigation items', () => {
    render(<App />)
    const dashboardLinks = screen.getAllByText('Dashboard')
    expect(dashboardLinks.length).toBeGreaterThan(0)
    expect(screen.getByText('Organizations')).toBeTruthy()
    expect(screen.getByText('Contacts')).toBeTruthy()
    expect(screen.getByText('Deals')).toBeTruthy()
    expect(screen.getByText('Pipeline')).toBeTruthy()
  })
})
