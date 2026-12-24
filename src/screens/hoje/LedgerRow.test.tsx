import { afterEach, describe, expect, it, vi } from 'vitest'
import { act, fireEvent, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { renderWithProviders } from '@/test/utils'
import { LedgerRow } from './LedgerRow'
import type { Entry } from '@/features/entries/cache'

vi.mock('@/lib/supabase', () => ({
  supabase: {
    storage: {
      from: () => ({
        createSignedUrl: vi
          .fn()
          .mockResolvedValue({ data: { signedUrl: 'https://x/signed.jpg' }, error: null }),
      }),
    },
  },
}))

const motionPrefs = vi.hoisted(() => ({ reduced: false }))
vi.mock('motion/react', async (importOriginal) => ({
  ...(await importOriginal<typeof import('motion/react')>()),
  useReducedMotion: () => motionPrefs.reduced,
}))

const entry = {
  id: 'e1',
  profile_id: 'u1',
  group_id: 'g1',
  total_ml: 1800,
  composition: [
    { kind: 'bottle', name: 'Garrafa azul', volume_ml: 1500, qty: 1 },
    { kind: 'loose', amount_ml: 300 },
  ],
  note: 'pós treino',
  photo_path: null,
  thumb_path: null,
  drank_at: '2026-09-01T14:00:00+00:00',
  drank_on: '2026-09-01',
  created_at: '2026-09-01T14:00:00+00:00',
  updated_at: '2026-09-01T14:00:00+00:00',
  deleted_at: null,
} as Entry

function renderRow(overrides: Partial<Parameters<typeof LedgerRow>[0]> = {}) {
  return renderWithProviders(
    <LedgerRow
      entry={entry}
      isOwn
      pending={false}
      failed={false}
      onEdit={vi.fn()}
      onDelete={vi.fn()}
      onRetry={vi.fn()}
      {...overrides}
    />,
  )
}

describe('LedgerRow', () => {
  afterEach(() => {
    vi.useRealTimers()
    motionPrefs.reduced = false
  })

  it('shows the time, the total, the bottle and the note', () => {
    renderRow()
    expect(screen.getByText('11:00')).toBeInTheDocument() // 14:00Z = 11:00 São Paulo
    expect(screen.getByText('1,8 L')).toBeInTheDocument()
    expect(screen.getByText('Garrafa azul + 300 ml')).toBeInTheDocument()
    expect(screen.getByText('pós treino')).toBeInTheDocument()
  })

  it('a loose-only register shows its amount once, expanded or not', async () => {
    const looseOnly = {
      ...entry,
      composition: [{ kind: 'loose', amount_ml: 600 }],
      note: null,
      total_ml: 600,
    } as Entry
    renderRow({ entry: looseOnly })
    expect(screen.getAllByText('600 ml')).toHaveLength(1)
    await userEvent.click(screen.getByRole('button', { expanded: false }))
    expect(screen.getAllByText('600 ml')).toHaveLength(1)
  })

  it('marks the row aria-expanded and flips it on tap', async () => {
    renderRow()
    const row = screen.getByText('11:00').closest('button')
    expect(row).toHaveAttribute('aria-expanded', 'false')
    await userEvent.click(row!)
    expect(row).toHaveAttribute('aria-expanded', 'true')
  })

  it('expands to what it was made of and the actions, on your own rows', async () => {
    const onEdit = vi.fn()
    renderRow({ onEdit })
    await userEvent.click(screen.getByText('11:00'))
    expect(screen.getByText('1 × Garrafa azul 1,5 L')).toBeInTheDocument()
    expect(screen.getByText('+ 300 ml')).toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: 'Editar' }))
    expect(onEdit).toHaveBeenCalled()
  })

  it('hides actions on the partner rows', async () => {
    renderRow({ isOwn: false })
    await userEvent.click(screen.getByText('11:00'))
    expect(screen.getByText('1 × Garrafa azul 1,5 L')).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Editar' })).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Excluir' })).not.toBeInTheDocument()
  })

  it('deletes only on the second tap', async () => {
    const onDelete = vi.fn()
    renderRow({ onDelete })
    await userEvent.click(screen.getByText('11:00'))
    await userEvent.click(screen.getByRole('button', { name: 'Excluir' }))
    expect(onDelete).not.toHaveBeenCalled()
    await userEvent.click(screen.getByRole('button', { name: 'Excluir mesmo?' }))
    expect(onDelete).toHaveBeenCalled()
  })

  it('resets the delete confirm when the row collapses', async () => {
    const onDelete = vi.fn()
    renderRow({ onDelete })
    await userEvent.click(screen.getByText('11:00'))
    await userEvent.click(screen.getByRole('button', { name: 'Excluir' }))
    await userEvent.click(screen.getByText('11:00')) // collapse
    await userEvent.click(screen.getByText('11:00')) // re-expand
    expect(screen.getByRole('button', { name: 'Excluir' })).toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: 'Excluir' }))
    expect(onDelete).not.toHaveBeenCalled()
  })

  it('shows the thumbnail once the signed URL resolves', async () => {
    const withThumb = { ...entry, thumb_path: 'g1/u1/e1_thumb.jpg' } as Entry
    const { container } = renderRow({ entry: withThumb })
    // the thumb is decorative (alt=""), so it carries an ARIA "presentation" role rather
    // than "img" — assert on the element directly instead of screen.findByRole('img')
    await waitFor(() => expect(container.querySelector('img')).toBeInTheDocument())
  })

  it('shows the pending dot while the entry waits in the outbox', () => {
    renderRow({ pending: true })
    expect(screen.getByRole('img', { name: 'Aguardando envio' })).toBeInTheDocument()
  })

  it('shows the failed dot with its own label', () => {
    renderRow({ failed: true })
    expect(screen.getByRole('img', { name: 'Falha ao enviar' })).toBeInTheDocument()
  })

  it('a failed entry shows the retry line and taps call onRetry', async () => {
    const onRetry = vi.fn()
    renderRow({ failed: true, onRetry })
    await userEvent.click(
      screen.getByRole('button', { name: 'Falha ao enviar, tentar novamente' }),
    )
    expect(onRetry).toHaveBeenCalled()
  })

  it('a pending own entry still offers Editar when expanded', async () => {
    // deviation settled in this plan: pending entries stay editable; edits merge into the queued op
    renderRow({ pending: true })
    await userEvent.click(screen.getByText('11:00'))
    expect(screen.getByRole('button', { name: 'Editar' })).toBeInTheDocument()
  })

  it('a partner row with nothing more to tell is plain text, not a button that does nothing', () => {
    renderRow({ isOwn: false, entry: { ...entry, composition: [{ kind: 'loose', amount_ml: 1800 }], note: null } })
    expect(screen.getByText('1,8 L')).toBeInTheDocument()
    expect(screen.queryByRole('button')).toBeNull()
  })

  it('shows its photo when expanded, and the whole screen of it on a tap', async () => {
    renderRow({ entry: { ...entry, photo_path: 'g1/u1/e1.jpg', thumb_path: 'g1/u1/e1_thumb.jpg' } })
    await userEvent.click(screen.getByText('11:00'))
    await userEvent.click(await screen.findByRole('button', { name: 'Foto do registro' }))
    expect(screen.getByRole('dialog', { name: 'Foto do registro' })).toBeInTheDocument()
    await userEvent.keyboard('{Escape}')
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())
  })

  it('"Excluir mesmo?" lapses back to "Excluir" after 3 s', () => {
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] })
    const onDelete = vi.fn()
    renderRow({ onDelete })
    fireEvent.click(screen.getByText('11:00'))
    fireEvent.click(screen.getByRole('button', { name: 'Excluir' }))
    act(() => vi.advanceTimersByTime(2999))
    expect(screen.getByRole('button', { name: 'Excluir mesmo?' })).toBeInTheDocument()
    act(() => vi.advanceTimersByTime(1))
    expect(screen.getByRole('button', { name: 'Excluir' })).toBeInTheDocument()
    expect(onDelete).not.toHaveBeenCalled()
  })

  it('collapsing drops the lapse timer, so a new question gets its full 3 s', () => {
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] })
    renderRow()
    const row = screen.getByText('11:00')
    fireEvent.click(row)
    fireEvent.click(screen.getByRole('button', { name: 'Excluir' }))
    act(() => vi.advanceTimersByTime(2000))
    fireEvent.click(row) // collapse
    fireEvent.click(row) // re-expand
    fireEvent.click(screen.getByRole('button', { name: 'Excluir' }))
    act(() => vi.advanceTimersByTime(1500)) // the first timer would have fired by now
    expect(screen.getByRole('button', { name: 'Excluir mesmo?' })).toBeInTheDocument()
    act(() => vi.advanceTimersByTime(1500))
    expect(screen.getByRole('button', { name: 'Excluir' })).toBeInTheDocument()
  })

  it('the details open from zero height', () => {
    renderRow()
    fireEvent.click(screen.getByText('11:00'))
    const panel = screen.getByRole('button', { name: 'Editar' }).closest('li > *') as HTMLElement
    expect(panel.style.height).toMatch(/^0(px)?$/)
  })

  it('under reduced motion the details only fade in, never grow', () => {
    motionPrefs.reduced = true
    renderRow()
    fireEvent.click(screen.getByText('11:00'))
    const panel = screen.getByRole('button', { name: 'Editar' }).closest('li > *') as HTMLElement
    expect(panel.style.opacity).toBe('0')
    expect(panel.style.height).toBe('')
  })
})
