import { afterEach, describe, expect, it, vi } from 'vitest'
import { ApiError } from '@/server/integrations/api-client'
import { getHealth } from './health-service'

afterEach(() => {
  vi.unstubAllGlobals()
  vi.unstubAllEnvs()
})

describe('getHealth', () => {
  it('calls /api/v1/health on API_BASE_URL and returns the body', async () => {
    vi.stubEnv('API_BASE_URL', 'http://api.test')
    const fetchMock = vi.fn().mockResolvedValue(new Response(JSON.stringify({ status: 'UP' }), { status: 200 }))
    vi.stubGlobal('fetch', fetchMock)

    await expect(getHealth()).resolves.toEqual({ status: 'UP' })
    expect(fetchMock).toHaveBeenCalledWith('http://api.test/api/v1/health')
  })

  it('throws ApiError with the status when the API fails', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response('', { status: 503 })))

    await expect(getHealth()).rejects.toEqual(expect.objectContaining({ status: 503 }))
    await expect(getHealth()).rejects.toBeInstanceOf(ApiError)
  })
})
