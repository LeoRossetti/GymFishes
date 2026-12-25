import { afterEach, describe, expect, it, vi, beforeEach } from 'vitest'
import { useState } from 'react'
import { act, fireEvent, render, renderHook, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { renderWithProviders } from '@/test/utils'
import { dayKey } from '@/lib/dates'
import { ToastProvider } from '@/ui/Toast'
import { RegisterSheet } from './RegisterSheet'
import type { Kept } from './useDraft'
import type { Entry } from '@/features/entries/cache'
import { onPour } from '@/features/world/pour'
import { clearShot, currentShot, liftNow, onFeed, onLift, useShot } from '@/features/world/shot'

const insertMutate = vi.fn()
const updateMutate = vi.fn()
const onClose = vi.fn()
const createBottleMock = vi.fn()

vi.mock('@/features/auth/AuthProvider', () => ({
  useSession: () => ({ session: { user: { id: 'u1' } }, loading: false }),
}))
vi.mock('@/features/profile/useBootstrap', () => ({
  useBootstrap: () => ({ data: { profile: { id: 'u1' }, groupId: 'g1' } }),
}))
vi.mock('@/features/bottles/queries', () => ({
  useBottles: () => ({
    data: [
      {
        id: 'b1',
        profile_id: 'u1',
        name: 'Garrafa azul',
        volume_ml: 1500,
        emoji: '💙',
        archived_at: null,
        created_at: '2026-08-01T00:00:00Z',
      },
    ],
  }),
}))
vi.mock('@/features/bottles/mutations', () => ({
  createBottle: (...args: unknown[]) => createBottleMock(...args),
}))
vi.mock('@/features/entries/mutations', () => ({
  useEntryOps: () => ({ insert: insertMutate, update: updateMutate, remove: vi.fn(), retry: vi.fn() }),
}))
vi.mock('@/features/group/queries', () => ({
  useMembers: () => ({
    data: [
      { id: 'u1', display_name: 'Leo', fish_variant: 'tambaqui', accent: 'blue', joined_at: '1' },
      { id: 'u2', display_name: 'Ana', fish_variant: 'betta', accent: 'pink', joined_at: '2' },
    ],
  }),
}))
const mirror = vi.hoisted(() => ({ entries: [] as unknown[] }))
vi.mock('@/features/entries/queries', () => ({ useEntries: () => ({ data: mirror.entries }) }))
const celebrate = vi.fn()
vi.mock('@/features/celebrations/CelebrationProvider', () => ({
  useCelebrations: () => ({ celebrate: (...args: unknown[]) => celebrate(...args), inline: null }),
}))

const photo = vi.hoisted(() => ({ ready: (() => {}) as (made: unknown) => void, broken: (() => {}) as () => void }))
vi.mock('@/lib/image', () => ({ processPhoto: () => new Promise((resolve, reject) => Object.assign(photo, { ready: resolve, broken: reject })) }))

let kept: { current: Kept | null }
const sheet = (entry?: Entry) => <RegisterSheet entry={entry} kept={kept} onClose={onClose} />
const stored = {
  id: 'e1', profile_id: 'u1', group_id: 'g1', total_ml: 500, composition: [{ kind: 'loose', amount_ml: 500 }], note: null, photo_path: null, thumb_path: null,
  drank_at: '2026-12-24T12:00:00Z', drank_on: '2026-12-24', created_at: '', updated_at: 'T1', deleted_at: null,
} as Entry
const total = () => screen.getByTestId('total').textContent
const typeDigits = async (...keys: string[]) => {
  await userEvent.click(screen.getByRole('button', { name: 'Teclado' }))
  for (const key of keys) await userEvent.click(screen.getByRole('button', { name: key }))
}

/** A screen with its water down to 540 px. */
function Under() {
  useShot({ biome: 'rio', top: 170, bottom: 540, cast: [], fullMl: 2000 })
  return null
}

describe('RegisterSheet', () => {
  beforeEach(() => {
    kept = { current: null }
    clearShot()
    insertMutate.mockReset()
    updateMutate.mockReset()
    onClose.mockReset()
    createBottleMock.mockReset()
    celebrate.mockReset()
  })

  it('disables the CTA at zero', () => {
    renderWithProviders(sheet())
    expect(screen.getByRole('button', { name: 'Registrar' })).toBeDisabled()
  })

  it('the dialog contains its own accessible dismiss; tapping it closes the sheet', async () => {
    renderWithProviders(sheet())
    const dialog = screen.getByRole('dialog')
    expect(dialog).toHaveAttribute('aria-modal', 'true')
    const closeButton = within(dialog).getByRole('button', { name: 'Fechar' })
    await userEvent.click(closeButton)
    expect(onClose).toHaveBeenCalled()
  })

  it('tapping the water closes the sheet', async () => {
    renderWithProviders(sheet())
    await userEvent.click(screen.getByTestId('agua'))
    expect(onClose).toHaveBeenCalled()
  })

  it('tapping a bottle raises the total; its own − and + change how many', async () => {
    renderWithProviders(sheet())
    await userEvent.click(screen.getByRole('button', { name: /^Garrafa azul/ }))
    expect(total()).toBe('1,5 L')
    await userEvent.click(screen.getByRole('button', { name: 'Garrafa azul: mais um' }))
    expect(total()).toBe('3 L')
    expect(screen.getByText('2 × Garrafa azul')).toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: 'Garrafa azul: menos um' }))
    expect(total()).toBe('1,5 L')
    await userEvent.click(screen.getByRole('button', { name: 'Garrafa azul: menos um' }))
    expect(total()).toBe('0 ml')
    expect(screen.queryByRole('button', { name: 'Garrafa azul: menos um' })).toBeNull()
  })

  it('the quick amounts add up, and the keypad types after them', async () => {
    renderWithProviders(sheet())
    await userEvent.click(screen.getByRole('button', { name: '+250' }))
    await userEvent.click(screen.getByRole('button', { name: '+250' }))
    expect(total()).toBe('500 ml')
    await typeDigits('0')
    expect(total()).toBe('5 L')
  })

  it('a tap on the total opens the keypad, and the same button goes back to the bottles', async () => {
    renderWithProviders(sheet())
    await userEvent.click(screen.getByTestId('total'))
    expect(screen.getByRole('button', { name: '7' })).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: '+250' })).toBeNull()
    await userEvent.click(screen.getByRole('button', { name: 'Garrafas' }))
    expect(screen.getByRole('button', { name: '+250' })).toBeInTheDocument()
  })

  it('Limpar appears once there is an amount and takes it all away', async () => {
    renderWithProviders(sheet())
    expect(screen.queryByRole('button', { name: 'Limpar' })).not.toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: /Garrafa azul/ }))
    await userEvent.click(screen.getByRole('button', { name: '+250' }))
    await userEvent.click(screen.getByRole('button', { name: 'Limpar' }))
    expect(total()).toBe('0 ml')
    expect(screen.queryByRole('button', { name: 'Garrafa azul: menos um' })).toBeNull()
    expect(screen.getByRole('button', { name: 'Registrar' })).toBeDisabled()
    expect(screen.queryByRole('button', { name: 'Limpar' })).not.toBeInTheDocument()
    expect(onClose).not.toHaveBeenCalled()
  })

  it('⌫ takes back a bottle tapped by mistake', async () => {
    renderWithProviders(sheet())
    await userEvent.click(screen.getByRole('button', { name: '+250' }))
    await userEvent.click(screen.getByRole('button', { name: /Garrafa azul/ }))
    await userEvent.click(screen.getByRole('button', { name: 'Apagar' }))
    expect(screen.getByRole('button', { name: /Registrar 250 ml/ })).toBeEnabled()
  })

  it('submits an insert with the composition and closes optimistically', async () => {
    renderWithProviders(sheet())
    await userEvent.click(screen.getByRole('button', { name: /Garrafa azul/ }))
    await userEvent.click(screen.getByRole('button', { name: /Registrar 1,5 L/ }))
    expect(insertMutate).toHaveBeenCalledTimes(1)
    const input = insertMutate.mock.calls[0]?.[0]
    expect(input.totalMl).toBe(1500)
    expect(input.composition).toEqual([
      { kind: 'bottle', name: 'Garrafa azul', volume_ml: 1500, qty: 1 },
    ])
    expect(onClose).toHaveBeenCalled()
  })

  it('a fast double-tap on the CTA only inserts once', async () => {
    renderWithProviders(sheet())
    await userEvent.click(screen.getByRole('button', { name: /Garrafa azul/ }))
    const cta = screen.getByRole('button', { name: /Registrar 1,5 L/ })
    fireEvent.click(cta)
    fireEvent.click(cta)
    expect(insertMutate).toHaveBeenCalledTimes(1)
  })

  it('opening the note focuses the field, and the same button puts it away', async () => {
    renderWithProviders(sheet())
    await userEvent.click(screen.getByRole('button', { name: 'Nota' }))
    expect(screen.getByRole('textbox', { name: 'Nota' })).toHaveFocus()
    await userEvent.click(screen.getByRole('button', { name: 'Nota' }))
    expect(screen.queryByRole('textbox')).toBeNull()
  })

  it('the clock dates the register, and says so once it is not now', async () => {
    renderWithProviders(sheet())
    fireEvent.change(screen.getByLabelText('Hora do registro'), { target: { value: '2026-09-01T08:30' } })
    expect(screen.getByText('terça, 1 de setembro, 08:30')).toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: '+250' }))
    await userEvent.click(screen.getByRole('button', { name: /Registrar/ }))
    expect(insertMutate.mock.calls[0]?.[0].drankAt.toISOString()).toBe('2026-09-01T11:30:00.000Z')
  })

  it('includes a typed nota on submit', async () => {
    renderWithProviders(sheet())
    await userEvent.click(screen.getByRole('button', { name: 'Nota' }))
    await userEvent.type(screen.getByRole('textbox'), 'pós treino')
    await userEvent.click(screen.getByRole('button', { name: 'Nota' }))
    await userEvent.click(screen.getByRole('button', { name: '+100' }))
    await userEvent.click(screen.getByRole('button', { name: /Registrar/ }))
    expect(insertMutate.mock.calls[0]?.[0].note).toBe('pós treino')
  })

  it('shows a live character counter under the nota field', async () => {
    renderWithProviders(sheet())
    await userEvent.click(screen.getByRole('button', { name: 'Nota' }))
    expect(screen.getByText('0/140')).toBeInTheDocument()
    await userEvent.type(screen.getByRole('textbox'), 'pós treino')
    expect(screen.getByText('10/140')).toBeInTheDocument()
  })

  it('shows the cap line and disables the CTA once the total exceeds the maximum', async () => {
    renderWithProviders(sheet())
    const chip = screen.getByRole('button', { name: /^Garrafa azul/ })
    for (let i = 0; i < 14; i++) {
      fireEvent.click(chip)
    }
    expect(await screen.findByText('Máximo de 20 L por registro')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /Registrar/ })).toBeDisabled()
  })

  it('edit mode prefills and submits an update', async () => {
    const entry = {
      id: 'e1',
      profile_id: 'u1',
      group_id: 'g1',
      total_ml: 1800,
      composition: [
        { kind: 'bottle', name: 'Garrafa azul', volume_ml: 1500, qty: 1 },
        { kind: 'loose', amount_ml: 300 },
      ],
      note: null,
      photo_path: null,
      thumb_path: null,
      drank_at: '2026-09-01T11:00:00+00:00',
      drank_on: '2026-09-01',
      created_at: '2026-09-01T11:00:00+00:00',
      updated_at: '2026-09-01T11:00:00+00:00',
      deleted_at: null,
    } as Entry
    renderWithProviders(sheet(entry))
    expect(total()).toBe('1,8 L')
    await userEvent.click(screen.getByRole('button', { name: /Salvar alterações/ }))
    expect(updateMutate).toHaveBeenCalledTimes(1)
    const [target, patch] = updateMutate.mock.calls[0]!
    expect(target.id).toBe('e1')
    expect(patch.total_ml).toBe(1800)
  })

  it('removing an existing photo in edit mode clears the paths on save', async () => {
    const entry = {
      id: 'e1',
      profile_id: 'u1',
      group_id: 'g1',
      total_ml: 1800,
      composition: [
        { kind: 'bottle', name: 'Garrafa azul', volume_ml: 1500, qty: 1 },
        { kind: 'loose', amount_ml: 300 },
      ],
      note: null,
      photo_path: 'g1/u1/e1.jpg',
      thumb_path: 'g1/u1/e1_thumb.jpg',
      drank_at: '2026-09-01T11:00:00+00:00',
      drank_on: '2026-09-01',
      created_at: '2026-09-01T11:00:00+00:00',
      updated_at: '2026-09-01T11:00:00+00:00',
      deleted_at: null,
    } as Entry
    renderWithProviders(sheet(entry))
    await userEvent.click(screen.getByRole('button', { name: 'Remover foto' }))
    await userEvent.click(screen.getByRole('button', { name: /Salvar alterações/ }))
    expect(updateMutate).toHaveBeenCalledTimes(1)
    const patch = updateMutate.mock.calls[0]?.[1]
    expect(patch.photo_path).toBeNull()
    expect(patch.thumb_path).toBeNull()
  })

  it('hands the mirror before and after the insert to the celebrations', async () => {
    const inserted = {
      id: 'e9',
      profile_id: 'u1',
      group_id: 'g1',
      total_ml: 1500,
      composition: [],
      note: null,
      photo_path: null,
      thumb_path: null,
      drank_at: new Date().toISOString(),
      drank_on: '2026-09-08',
      created_at: new Date().toISOString(),
      updated_at: '',
      deleted_at: null,
    } as Entry
    insertMutate.mockReturnValue(inserted)
    renderWithProviders(sheet())
    await userEvent.click(screen.getByRole('button', { name: /Garrafa azul/ }))
    await userEvent.click(screen.getByRole('button', { name: /Registrar 1,5 L/ }))
    expect(celebrate).toHaveBeenCalledWith([], [inserted])
  })

  it('surfaces a toast and keeps the form open when creating a bottle fails', async () => {
    createBottleMock.mockRejectedValueOnce(new Error('boom'))
    renderWithProviders(
      <ToastProvider>
        {sheet()}
      </ToastProvider>,
    )
    await userEvent.click(screen.getByRole('button', { name: 'Nova garrafa' }))
    await userEvent.type(screen.getByLabelText('Nome da garrafa'), 'Copo')
    await userEvent.type(screen.getByLabelText('Volume (ml)'), '300')
    await userEvent.click(screen.getByRole('button', { name: 'Salvar garrafa' }))
    expect(await screen.findByRole('status')).toHaveTextContent('Algo deu errado. Tente de novo.')
    expect(screen.getByLabelText('Nome da garrafa')).toBeInTheDocument()
  })

  it('taking the focus never scrolls the sheet: it starts under the screen, and the water would be measured up there', () => {
    const focus = vi.spyOn(HTMLElement.prototype, 'focus')
    renderWithProviders(sheet())
    expect(screen.getByRole('button', { name: 'Fechar' })).toHaveFocus()
    expect(focus.mock.calls.length).toBeGreaterThan(0)
    for (const [how] of focus.mock.calls) expect(how).toEqual({ preventScroll: true })
    focus.mockRestore()
  })

  it('moves focus to the handle on open and closes on Escape', async () => {
    renderWithProviders(sheet())
    expect(screen.getByRole('button', { name: 'Fechar' })).toHaveFocus()
    await userEvent.keyboard('{Escape}')
    expect(onClose).toHaveBeenCalledTimes(1)
  })

  it('the total echoes the typed digits immediately, while the placar counts up to them', async () => {
    vi.stubGlobal('matchMedia', () => ({ matches: false, addEventListener() {}, removeEventListener() {} }))
    try {
      renderWithProviders(sheet())
      await typeDigits('2', '5', '0')
      expect(total()).toBe('250 ml')
    } finally {
      vi.unstubAllGlobals()
    }
  })

  it('pushes the river up as it rises, in the same movement', async () => {
    vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockImplementation(function (this: HTMLElement) {
      return this.hasAttribute('data-sheet') ? new DOMRect(0, 420, 393, 251) : new DOMRect(0, 59, 393, 111)
    })
    vi.spyOn(HTMLElement.prototype, 'offsetHeight', 'get').mockReturnValue(251)
    renderHook(() => useShot({ biome: 'rio', top: 170, bottom: 540, fullMl: 2000, cast: [] }))
    const seen: (number | null)[] = []
    const off = onLift(() => seen.push(liftNow()))
    const { unmount } = renderWithProviders(sheet())
    expect(liftNow()).toBe(0)
    await vi.waitFor(() => expect(liftNow()).toBe(120))
    // the river itself stays as it was, and never jumps
    expect(currentShot()!.bottom).toBe(540)
    expect(seen.length).toBeGreaterThan(4)
    off()
    unmount()
    expect(liftNow()).toBeNull()
  })

  it('slides over the water without squeezing it: the river keeps its size under the sheet', () => {
    const under = render(<Under />)
    renderWithProviders(sheet())
    expect(currentShot()?.cast.map((s) => s.fish)).toEqual(['tambaqui', 'betta'])
    expect(currentShot()?.bottom).toBe(540)
    under.unmount()
  })

  it('shows over the water what the register would leave, and asks for your ghost there', async () => {
    renderWithProviders(sheet())
    expect(currentShot()?.cast.map((s) => s.key)).toEqual(['u1', 'u2'])
    await userEvent.click(screen.getByRole('button', { name: '+500' }))
    expect(screen.getByRole('group', { name: 'Você: 500 ml' })).toBeInTheDocument()
    expect(screen.getByText('Você fica 500 ml na frente')).toBeInTheDocument()
    expect(currentShot()?.scale).toBe(true)
    expect(currentShot()?.cast.at(-1)).toMatchObject({ key: 'pouso', fish: 'tambaqui', ml: 500, ghost: currentShot()?.cast[0]?.key })
  })

  it('counts the water once while it leaves: the register is already in the placar behind it', async () => {
    const made = { ...stored, id: 'e9', total_ml: 500, drank_at: new Date().toISOString(), drank_on: dayKey(new Date()) }
    insertMutate.mockReturnValue(made)
    const Screen = () => {
      const [, setAgain] = useState(0)
      return <div onContextMenu={() => setAgain((n) => n + 1)}>{sheet()}</div>
    }
    renderWithProviders(<Screen />)
    await userEvent.click(screen.getByRole('button', { name: '+500' }))
    await userEvent.click(screen.getByRole('button', { name: /Registrar/ }))
    mirror.entries = [made]
    fireEvent.contextMenu(screen.getByRole('dialog'))
    expect(screen.getByText('Você está 500 ml na frente')).toBeInTheDocument()
    mirror.entries = []
  })

  it('calls your fish up to eat what you registered', async () => {
    const eaten = vi.fn()
    const off = onFeed(eaten)
    insertMutate.mockReturnValue({ id: 'e9', drank_at: new Date().toISOString() })
    renderWithProviders(sheet())
    await userEvent.click(screen.getByRole('button', { name: '+500' }))
    await userEvent.click(screen.getByRole('button', { name: /Registrar/ }))
    expect(eaten).toHaveBeenCalledWith('u1')
    off()
  })

  describe('the water you drank', () => {
    const fell = vi.fn((_ml: number) => ({ lands: 500, runs: 0.6 }))
    const eaten = vi.fn()
    const day = (back: number) => new Date(Date.now() - back * 86_400_000)
    const register = async (at: Date) => {
      insertMutate.mockReturnValue({ id: 'e9', drank_at: at.toISOString(), drank_on: dayKey(at) })
      renderWithProviders(sheet())
      await userEvent.click(screen.getByRole('button', { name: '+250' }))
      await userEvent.click(screen.getByRole('button', { name: '+500' }))
      await userEvent.click(screen.getByRole('button', { name: /Registrar/ }))
    }
    let off: (() => void)[] = []
    beforeEach(() => void (off = [onPour(fell), onFeed(eaten)]))
    afterEach(() => {
      off.forEach((f) => f())
      fell.mockClear()
      eaten.mockClear()
    })

    it('falls into the river, all of it, and nobody comes up to eat', async () => {
      await register(day(0))
      expect(fell.mock.calls).toEqual([[750]])
      expect(eaten).not.toHaveBeenCalled()
    })

    it('on its way out goes on showing where the water will take you', async () => {
      const at = new Date().toISOString()
      insertMutate.mockReturnValue({ id: 'e9', drank_at: at, drank_on: dayKey(new Date()) })
      const { rerender } = renderWithProviders(sheet())
      await userEvent.click(screen.getByRole('button', { name: '+500' }))
      await userEvent.click(screen.getByRole('button', { name: /Registrar/ }))
      mirror.entries = [{ ...stored, id: 'e9', drank_at: at, drank_on: dayKey(new Date()) }]
      rerender(sheet())
      expect(screen.getByRole('group', { name: 'Você: 500 ml' })).toBeInTheDocument()
      expect(currentShot()?.cast.map((s) => [s.ghost, s.ml])).toEqual([[undefined, 0], [undefined, 0], ['u1', 500]])
      mirror.entries = []
    })

    it('does not fall for another day: the fish comes up to eat', async () => {
      await register(day(1))
      expect(fell).not.toHaveBeenCalled()
      expect(eaten).toHaveBeenCalledWith('u1')
    })

    it('does not fall under a celebration', async () => {
      celebrate.mockReturnValueOnce(true)
      await register(day(0))
      expect(fell).not.toHaveBeenCalled()
      expect(eaten).not.toHaveBeenCalled()
    })

    it('does not fall for an edit', async () => {
      renderWithProviders(sheet({ ...stored, drank_at: new Date().toISOString(), drank_on: dayKey(new Date()) }))
      await userEvent.click(screen.getByRole('button', { name: '+500' }))
      await userEvent.click(screen.getByRole('button', { name: /Salvar/ }))
      expect(updateMutate).toHaveBeenCalled()
      expect(fell).not.toHaveBeenCalled()
      expect(eaten).not.toHaveBeenCalled()
    })
  })

  it('leaves the meal out when the register earns the full screen', async () => {
    const eaten = vi.fn()
    const off = onFeed(eaten)
    insertMutate.mockReturnValue({ id: 'e9', drank_at: new Date().toISOString() })
    celebrate.mockReturnValueOnce(true)
    renderWithProviders(sheet())
    await userEvent.click(screen.getByRole('button', { name: '+500' }))
    await userEvent.click(screen.getByRole('button', { name: /Registrar/ }))
    expect(celebrate).toHaveBeenCalled()
    expect(eaten).not.toHaveBeenCalled()
    off()
  })

  it('keeps what you had typed when it closes by accident, until it is saved or cleared', async () => {
    const first = renderWithProviders(sheet())
    await userEvent.click(screen.getByRole('button', { name: /^Garrafa azul/ }))
    first.unmount()
    const second = renderWithProviders(sheet())
    expect(total()).toBe('1,5 L')
    await userEvent.click(screen.getByRole('button', { name: 'Limpar' }))
    second.unmount()
    const third = renderWithProviders(sheet())
    expect(total()).toBe('0 ml')
    await userEvent.click(screen.getByRole('button', { name: '+100' }))
    await userEvent.click(screen.getByRole('button', { name: /Registrar/ }))
    third.unmount()
    renderWithProviders(sheet())
    expect(total()).toBe('0 ml')
  })

  it('an edit given up is given up: the register opens as it is', () => {
    const first = renderWithProviders(sheet(stored))
    fireEvent.click(screen.getByRole('button', { name: '+500' }))
    expect(total()).toBe('1 L')
    first.unmount()
    renderWithProviders(sheet(stored))
    expect(total()).toBe('500 ml')
  })

  it('what is touched while the sheet leaves does not come back in the next one', async () => {
    const first = renderWithProviders(sheet())
    fireEvent.click(screen.getByRole('button', { name: '+500' }))
    fireEvent.click(screen.getByRole('button', { name: 'Registrar 500 ml' }))
    fireEvent.click(screen.getByRole('button', { name: '+250' }))
    first.unmount()
    renderWithProviders(sheet())
    expect(total()).toBe('0 ml')
  })

  describe('a photo still being prepared', () => {
    const pick = () => {
      URL.createObjectURL = () => 'blob:photo'
      fireEvent.change(document.querySelector('input[type=file]')!, { target: { files: [new File(['x'], 'a.jpg', { type: 'image/jpeg' })] } })
    }

    it('is waited for, and goes with the register', async () => {
      renderWithProviders(sheet())
      fireEvent.click(screen.getByRole('button', { name: '+500' }))
      pick()
      expect(screen.getByRole('button', { name: 'Preparando a foto…' })).toBeDisabled()
      const [blob, thumb] = [new Blob(['p']), new Blob(['t'])]
      await act(async () => photo.ready({ photo: blob, thumb }))
      fireEvent.click(screen.getByRole('button', { name: 'Registrar 500 ml' }))
      expect(insertMutate).toHaveBeenCalledWith(expect.objectContaining({ photo: { photo: blob, thumb } }))
    })

    it('does not hold the register when it cannot be used', async () => {
      renderWithProviders(<ToastProvider>{sheet()}</ToastProvider>)
      fireEvent.click(screen.getByRole('button', { name: '+500' }))
      pick()
      await act(async () => photo.broken())
      expect(screen.getByRole('button', { name: 'Registrar 500 ml' })).toBeEnabled()
    })
  })

  describe('a time chosen and the sheet closed', () => {
    const NOON = '2026-12-24T15:00:00Z'
    beforeEach(() => void vi.useFakeTimers({ toFake: ['Date'], now: new Date(NOON) }))
    afterEach(() => void vi.useRealTimers())
    const yesterday = () => fireEvent.change(screen.getByLabelText('Hora do registro'), { target: { value: '2026-12-23T22:00' } })

    it('says nothing about the next register when nothing had been drunk', () => {
      const first = renderWithProviders(sheet())
      yesterday()
      first.unmount()
      renderWithProviders(sheet())
      expect(screen.getByText('agora, 12:00')).toBeInTheDocument()
    })

    it('comes back with its amount right after, and not later', () => {
      const first = renderWithProviders(sheet())
      fireEvent.click(screen.getByRole('button', { name: '+500' }))
      yesterday()
      first.unmount()
      vi.setSystemTime(new Date('2026-12-24T15:09:00Z'))
      const second = renderWithProviders(sheet())
      expect(total()).toBe('500 ml')
      expect(screen.getByText('quarta, 23 de dezembro, 22:00')).toBeInTheDocument()
      second.unmount()
      vi.setSystemTime(new Date('2026-12-24T15:11:00Z'))
      renderWithProviders(sheet())
      expect(total()).toBe('0 ml')
      expect(screen.getByText('agora, 12:11')).toBeInTheDocument()
    })
  })

  it('a kept draft that was never dated is still about now', async () => {
    vi.useFakeTimers({ toFake: ['Date'], now: new Date('2026-12-24T15:00:00Z') })
    try {
      const first = renderWithProviders(sheet())
      fireEvent.click(screen.getByRole('button', { name: '+100' }))
      first.unmount()
      vi.setSystemTime(new Date('2026-12-24T15:05:00Z'))
      renderWithProviders(sheet())
      expect(screen.getByText('agora, 12:05')).toBeInTheDocument()
    } finally {
      vi.useRealTimers()
    }
  })
})
