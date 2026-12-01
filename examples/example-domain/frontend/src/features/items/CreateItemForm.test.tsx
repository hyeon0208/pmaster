import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { CreateItemForm } from './CreateItemForm'

const json = (body: unknown, status: number) =>
  new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } })

describe('CreateItemForm', () => {
  afterEach(() => {
    cleanup()
    vi.unstubAllGlobals()
  })

  it('creates an item and shows it', async () => {
    const fetchMock = vi.fn().mockResolvedValue(json({ id: 1, name: 'apple' }, 201))
    vi.stubGlobal('fetch', fetchMock)
    render(<CreateItemForm />)

    fireEvent.change(screen.getByLabelText('이름'), { target: { value: 'apple' } })
    fireEvent.click(screen.getByRole('button', { name: '만들기' }))

    expect(await screen.findByText('#1 apple')).toBeInTheDocument()
    expect(fetchMock).toHaveBeenCalledWith('/api/v1/items', expect.objectContaining({ method: 'POST' }))
  })

  it('shows an error when the server rejects the request', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(json({ code: 'INVALID_REQUEST', message: 'bad' }, 400)))
    render(<CreateItemForm />)

    fireEvent.change(screen.getByLabelText('이름'), { target: { value: ' ' } })
    fireEvent.click(screen.getByRole('button', { name: '만들기' }))

    expect(await screen.findByRole('alert')).toHaveTextContent('만들지 못했습니다')
  })
})
