import { describe, it, expect, vi } from 'vitest'
import { render, screen, fireEvent, waitFor } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { ContactForm } from './ContactForm'

// Mock the organizations api so the form renders without network
vi.mock('@/features/organizations/api', () => ({
  useOrganizations: () => ({ data: [{ id: 1, name: 'Acme Corp' }] }),
}))

function wrapper({ children }: { children: React.ReactNode }) {
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  return <QueryClientProvider client={qc}>{children}</QueryClientProvider>
}

describe('ContactForm', () => {
  it('new contact defaults to Lead status', () => {
    render(<ContactForm open onClose={vi.fn()} onSubmit={vi.fn()} />, { wrapper })
    const statusSelect = screen.getByDisplayValue('Lead')
    expect(statusSelect).toBeTruthy()
  })

  it('requires name', async () => {
    const onSubmit = vi.fn()
    render(<ContactForm open onClose={vi.fn()} onSubmit={onSubmit} />, { wrapper })
    fireEvent.click(screen.getByText('Save'))
    await waitFor(() => {
      expect(screen.getByText('Name is required')).toBeTruthy()
    })
    expect(onSubmit).not.toHaveBeenCalled()
  })

  it('validates email format', async () => {
    render(<ContactForm open onClose={vi.fn()} onSubmit={vi.fn()} />, { wrapper })
    fireEvent.change(screen.getByPlaceholderText('Jane Smith'), { target: { value: 'Test User' } })
    fireEvent.change(screen.getByPlaceholderText('jane@example.com'), {
      target: { value: 'not-an-email' },
    })
    fireEvent.click(screen.getByText('Save'))
    await waitFor(() => {
      expect(screen.getByText('Invalid email')).toBeTruthy()
    })
  })

  it('submits with correct data for new contact', async () => {
    const onSubmit = vi.fn()
    render(<ContactForm open onClose={vi.fn()} onSubmit={onSubmit} />, { wrapper })
    fireEvent.change(screen.getByPlaceholderText('Jane Smith'), { target: { value: 'John Doe' } })
    fireEvent.click(screen.getByText('Save'))
    await waitFor(() => {
      expect(onSubmit).toHaveBeenCalledWith(
        expect.objectContaining({ name: 'John Doe', status: 'lead' }),
      )
    })
  })

  it('populates form when editing existing contact', () => {
    const contact = {
      id: 5,
      name: 'Jane Smith',
      email: 'jane@example.com',
      phone: null,
      status: 'qualified' as const,
      organization_id: 1,
      organization_name: 'Acme Corp',
      notes: null,
      created_at: '2026-01-01',
    }
    render(<ContactForm open onClose={vi.fn()} onSubmit={vi.fn()} initial={contact} />, { wrapper })
    expect((screen.getByDisplayValue('Jane Smith') as HTMLInputElement).value).toBe('Jane Smith')
    expect(screen.getByDisplayValue('Qualified')).toBeTruthy()
  })
})
