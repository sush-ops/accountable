import { describe, it, expect, vi } from 'vitest'
import { render, screen, fireEvent } from '@testing-library/react'
import { createColumnHelper } from '@tanstack/react-table'
import { DataTable } from './DataTable'

interface Row {
  id: number
  name: string
  value: number
}
const col = createColumnHelper<Row>()
const columns = [
  col.accessor('name', { header: 'Name' }),
  col.accessor('value', { header: 'Value' }),
]
const data: Row[] = [
  { id: 1, name: 'Alpha Corp', value: 1000 },
  { id: 2, name: 'Beta Inc', value: 2000 },
  { id: 3, name: 'Gamma Ltd', value: 3000 },
]

describe('DataTable', () => {
  it('shows record count chip', () => {
    render(<DataTable data={data} columns={columns} />)
    expect(screen.getByText('3 records')).toBeTruthy()
  })

  it('filters by search and updates count', () => {
    render(<DataTable data={data} columns={columns} searchQuery="alpha" />)
    expect(screen.getByText(/Showing 1 of 3/)).toBeTruthy()
    expect(screen.getByText('Alpha Corp')).toBeTruthy()
    expect(screen.queryByText('Beta Inc')).toBeNull()
  })

  it('calls onRowClick when row clicked', () => {
    const handler = vi.fn()
    render(<DataTable data={data} columns={columns} onRowClick={handler} />)
    fireEvent.click(screen.getByText('Alpha Corp'))
    expect(handler).toHaveBeenCalledWith(data[0])
  })

  it('action buttons stop row click propagation', () => {
    const rowClick = vi.fn()
    const editClick = vi.fn()
    render(<DataTable data={data} columns={columns} onRowClick={rowClick} onEdit={editClick} />)
    const editButtons = screen.getAllByLabelText('Edit')
    fireEvent.click(editButtons[0])
    expect(editClick).toHaveBeenCalledWith(data[0])
    expect(rowClick).not.toHaveBeenCalled()
  })

  it('sorts ascending then descending on header click', () => {
    render(<DataTable data={data} columns={columns} />)
    const nameHeader = screen.getByText('Name')
    fireEvent.click(nameHeader)
    const rows = screen.getAllByRole('row')
    // First data row should be Alpha Corp (ascending)
    expect(rows[1].textContent).toContain('Alpha Corp')
    fireEvent.click(nameHeader)
    // After second click descending: Gamma first
    const rows2 = screen.getAllByRole('row')
    expect(rows2[1].textContent).toContain('Gamma Ltd')
  })

  it('shows empty state when no data', () => {
    render(<DataTable data={[]} columns={columns} emptyTitle="Nothing here" />)
    expect(screen.getByText('Nothing here')).toBeTruthy()
  })
})
