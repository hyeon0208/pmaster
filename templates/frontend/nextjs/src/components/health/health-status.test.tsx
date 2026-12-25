import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { HealthStatus } from './health-status'

describe('HealthStatus', () => {
  it('shows the API status', () => {
    render(<HealthStatus health={{ status: 'UP' }} />)

    expect(screen.getByText('API 상태: UP')).toBeInTheDocument()
  })

  it('shows an alert when the API is unreachable', () => {
    render(<HealthStatus health={null} />)

    expect(screen.getByRole('alert')).toHaveTextContent('API에 연결할 수 없습니다.')
  })
})
