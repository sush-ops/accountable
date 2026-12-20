import { describe, it, expect } from 'vitest'
import { render, screen } from '@testing-library/react'
import App from './App'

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
