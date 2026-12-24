import { describe, expect, it, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import { SyncPill } from './SyncPill'

const status = vi.hoisted(() => ({ offline: false, stale: false }))
vi.mock('@/features/entries/queries', () => ({
  useSyncStatus: () => ({ ...status }),
}))
const failed = vi.hoisted(() => new Set<string>())
vi.mock('@/features/entries/outboxStore', () => ({ useOutboxStatus: () => ({ pending: new Set(), failed, queued: failed }) }))

describe('SyncPill', () => {
  it('renders nothing when online and fresh', () => {
    status.offline = false
    status.stale = false
    const { container } = render(<SyncPill groupId="g1" />)
    expect(container).toBeEmptyDOMElement()
  })
  it('shows Sem conexão when offline', () => {
    status.offline = true
    status.stale = false
    render(<SyncPill groupId="g1" />)
    expect(screen.getByText('Sem conexão')).toBeInTheDocument()
  })
  it('says when a register of yours was not sent, unless there is no connection at all', () => {
    failed.add('e1')
    status.offline = false
    status.stale = true
    const { rerender } = render(<SyncPill groupId="g1" />)
    expect(screen.getByRole('status')).toHaveTextContent('Falha ao enviar')
    status.offline = true
    rerender(<SyncPill groupId="g2" />)
    expect(screen.getByRole('status')).toHaveTextContent('Sem conexão')
    failed.clear()
  })
  it('shows Pode estar desatualizado when stale', () => {
    status.offline = false
    status.stale = true
    render(<SyncPill groupId="g1" />)
    expect(screen.getByRole('status')).toHaveTextContent('Pode estar desatualizado')
  })
})
