import { renderHook, act } from '@testing-library/react'
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest'
import { useTheme } from './theme'

// Node.js v22+ defines an unavailable `localStorage` global that shadows
// jsdom's. Stub it with a working in-memory implementation for these tests.
function makeStorageMock() {
  const store: Record<string, string> = {}
  return {
    getItem: (k: string) => store[k] ?? null,
    setItem: (k: string, v: string) => {
      store[k] = v
    },
    removeItem: (k: string) => {
      delete store[k]
    },
    clear: () => {
      Object.keys(store).forEach((k) => delete store[k])
    },
    get _store() {
      return store
    },
  }
}

describe('useTheme', () => {
  let storage: ReturnType<typeof makeStorageMock>

  beforeEach(() => {
    storage = makeStorageMock()
    vi.stubGlobal('localStorage', storage)
    document.documentElement.removeAttribute('data-theme')
  })

  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it('defaults to light when nothing is stored', () => {
    const { result } = renderHook(() => useTheme())
    expect(result.current.theme).toBe('light')
  })

  it('reads an existing stored dark value', () => {
    storage._store['theme'] = 'dark'
    const { result } = renderHook(() => useTheme())
    expect(result.current.theme).toBe('dark')
  })

  it('persists to localStorage when toggled to dark', () => {
    const { result } = renderHook(() => useTheme())
    act(() => result.current.toggleTheme())
    expect(storage._store['theme']).toBe('dark')
  })

  it('applies data-theme attribute to documentElement', () => {
    const { result } = renderHook(() => useTheme())
    act(() => result.current.toggleTheme())
    expect(document.documentElement.getAttribute('data-theme')).toBe('dark')
  })

  it('toggles from dark back to light', () => {
    storage._store['theme'] = 'dark'
    const { result } = renderHook(() => useTheme())
    act(() => result.current.toggleTheme())
    expect(result.current.theme).toBe('light')
    expect(storage._store['theme']).toBe('light')
  })
})
