import { describe, it, expect, vi } from 'vitest'
import { render, screen, fireEvent, waitFor } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { DealForm } from './DealForm'

vi.mock('@/features/organizations/api', () => ({
  useOrganizations: () => ({ data: [{ id: 1, name: 'Acme Corp' }] }),
}))

vi.mock('@/features/contacts/api', () => ({
  useContacts: () => ({
    data: [
      { id: 10, name: 'Alice', organization_id: 1 },
      { id: 11, name: 'Bob', organization_id: 2 },
    ],
  }),
}))

vi.mock('@/lib/meta', () => ({
  useToday: () => '2026-06-15',
}))

function wrapper({ children }: { children: React.ReactNode }) {
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  return <QueryClientProvider client={qc}>{children}</QueryClientProvider>
}

describe('DealForm', () => {
  it('requires name', async () => {
    const onSubmit = vi.fn()
    render(<DealForm open onClose={vi.fn()} onSubmit={onSubmit} />, { wrapper })
    fireEvent.click(screen.getByText('Save'))
    await waitFor(() => {
      expect(screen.getByText('Name is required')).toBeTruthy()
    })
    expect(onSubmit).not.toHaveBeenCalled()
  })

  it('fills probability when stage changes', async () => {
    render(<DealForm open onClose={vi.fn()} onSubmit={vi.fn()} />, { wrapper })
    const stageSelect = screen
      .getAllByRole('combobox')
      .find((el) => (el as HTMLSelectElement).value === 'new')!
    fireEvent.change(stageSelect, { target: { value: 'proposal' } })
    await waitFor(() => {
      const probInput = screen.getByDisplayValue('50')
      expect(probInput).toBeTruthy()
    })
  })

  it('locks probability at 100 for Won stage', async () => {
    render(<DealForm open onClose={vi.fn()} onSubmit={vi.fn()} />, { wrapper })
    const stageSelect = screen
      .getAllByRole('combobox')
      .find((el) => (el as HTMLSelectElement).value === 'new')!
    fireEvent.change(stageSelect, { target: { value: 'won' } })
    await waitFor(() => {
      const probInput = screen.getByDisplayValue('100') as HTMLInputElement
      expect(probInput.disabled).toBe(true)
    })
  })

  it('fills today as close date when Won is selected', async () => {
    render(<DealForm open onClose={vi.fn()} onSubmit={vi.fn()} />, { wrapper })
    const stageSelect = screen
      .getAllByRole('combobox')
      .find((el) => (el as HTMLSelectElement).value === 'new')!
    fireEvent.change(stageSelect, { target: { value: 'won' } })
    await waitFor(() => {
      const dateInput = screen.getByDisplayValue('2026-06-15') as HTMLInputElement
      expect(dateInput).toBeTruthy()
    })
  })

  it('groups org contacts first in picker when org selected', async () => {
    render(<DealForm open onClose={vi.fn()} onSubmit={vi.fn()} />, { wrapper })
    // Select org 1 (Acme Corp) — Alice belongs to org 1, Bob to org 2
    const orgSelect = screen
      .getAllByRole('combobox')
      .find((el) =>
        Array.from((el as HTMLSelectElement).options).some((o) => o.text === 'Acme Corp'),
      )!
    fireEvent.change(orgSelect, { target: { value: '1' } })
    await waitFor(() => {
      const groups = screen.getAllByRole('group')
      // "This organization" group should appear first
      expect(groups[0].getAttribute('label')).toBe('This organization')
    })
  })
})
