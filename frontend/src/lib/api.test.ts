import { describe, it, expect, vi, beforeEach } from 'vitest'
import { api } from './api'

beforeEach(() => {
  vi.restoreAllMocks()
})

describe('api', () => {
  it('throws ApiError with field errors on 422', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({
        ok: false,
        status: 422,
        json: () => Promise.resolve({ errors: { name: 'required' } }),
      }),
    )

    await expect(api.get('/api/test')).rejects.toMatchObject({
      status: 422,
      errors: { name: 'required' },
    })
  })

  it('throws ApiError with unreachable error on network failure', async () => {
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new Error('Network Error')))

    await expect(api.get('/api/test')).rejects.toMatchObject({
      status: 0,
    })
  })

  it('throws ApiError on 503', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({
        ok: false,
        status: 503,
        json: () => Promise.resolve({ detail: 'Service Unavailable' }),
      }),
    )

    await expect(api.get('/api/test')).rejects.toMatchObject({
      status: 503,
    })
  })
})
