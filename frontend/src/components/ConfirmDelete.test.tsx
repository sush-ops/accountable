import { describe, it, expect, vi } from 'vitest'
import { render, screen, fireEvent } from '@testing-library/react'
import { ConfirmDelete } from './ConfirmDelete'

describe('ConfirmDelete', () => {
  it('renders title and description', () => {
    render(
      <ConfirmDelete
        open
        onClose={vi.fn()}
        onConfirm={vi.fn()}
        title="Delete organization"
        description="This action cannot be undone."
      />
    )
    expect(screen.getByText('Delete organization')).toBeTruthy()
    expect(screen.getByText('This action cannot be undone.')).toBeTruthy()
  })

  it('calls onConfirm when Delete clicked', () => {
    const onConfirm = vi.fn()
    render(
      <ConfirmDelete open onClose={vi.fn()} onConfirm={onConfirm} />
    )
    fireEvent.click(screen.getByText('Delete'))
    expect(onConfirm).toHaveBeenCalled()
  })

  it('calls onClose when Cancel clicked', () => {
    const onClose = vi.fn()
    render(
      <ConfirmDelete open onClose={onClose} onConfirm={vi.fn()} />
    )
    fireEvent.click(screen.getByText('Cancel'))
    expect(onClose).toHaveBeenCalled()
  })

  it('shows Deleting… and disables buttons while pending', () => {
    render(
      <ConfirmDelete open onClose={vi.fn()} onConfirm={vi.fn()} isDeleting />
    )
    expect(screen.getByText('Deleting…')).toBeTruthy()
    expect(screen.getByText('Cancel').closest('button')).toHaveProperty('disabled', true)
  })

  it('is hidden when open=false', () => {
    render(
      <ConfirmDelete open={false} onClose={vi.fn()} onConfirm={vi.fn()} title="Hidden" />
    )
    expect(screen.queryByText('Hidden')).toBeNull()
  })
})
