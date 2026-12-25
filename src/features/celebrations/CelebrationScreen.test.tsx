import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import { act, fireEvent, render, screen } from '@testing-library/react'
import { loadArt } from '@/features/fish/svg'
import { clearShot, currentShot } from '@/features/world/shot'
import { CelebrationScreen } from './CelebrationScreen'

const me = { key: 'u1', fish: 'betta', colour: 'mostarda', ml: 1500 } as const
const cast = () => currentShot()?.cast ?? []
/** Lets the timers run and what they waited for arrive. */
const pass = (ms: number) => act(() => vi.advanceTimersByTimeAsync(ms))

describe('CelebrationScreen', () => {
  beforeAll(async () => {
    await Promise.all([loadArt('pufferfish'), loadArt('colisa'), import('@/features/cats/NinaEFred')])
  })
  beforeEach(() => void vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] }))
  afterEach(() => {
    vi.useRealTimers()
    clearShot()
  })

  it('announces a record and auto-dismisses after 4 seconds', () => {
    const onClose = vi.fn()
    render(<CelebrationScreen celebration={{ kind: 'record', ml: 4200 }} me={me} onClose={onClose} onChoose={vi.fn()} />)
    expect(screen.getByRole('dialog', { name: 'Novo recorde! 4,2 L' })).toBeInTheDocument()
    act(() => vi.advanceTimersByTime(3999))
    expect(onClose).not.toHaveBeenCalled()
    act(() => vi.advanceTimersByTime(1))
    expect(onClose).toHaveBeenCalledTimes(1)
  })

  it('is a modal dialog that takes focus on mount and announces itself for screen readers', () => {
    render(<CelebrationScreen celebration={{ kind: 'record', ml: 4200 }} me={me} onClose={vi.fn()} onChoose={vi.fn()} />)
    const dialog = screen.getByRole('dialog', { name: 'Novo recorde! 4,2 L' })
    expect(dialog).toHaveAttribute('aria-modal', 'true')
    expect(dialog).toHaveFocus()
    expect(screen.getByRole('status')).toHaveTextContent('Novo recorde! 4,2 L')
  })

  it('takes the focus without scrolling the water', () => {
    const focus = vi.spyOn(HTMLElement.prototype, 'focus')
    render(<CelebrationScreen celebration={{ kind: 'record', ml: 4200 }} me={me} onClose={vi.fn()} onChoose={vi.fn()} />)
    expect(focus.mock.calls).toEqual([[{ preventScroll: true }]])
    focus.mockRestore()
  })

  it('a record and a streak take your own fish down into the deep', () => {
    render(<CelebrationScreen celebration={{ kind: 'record', ml: 4200 }} me={me} onClose={vi.fn()} onChoose={vi.fn()} />)
    expect(cast()).toMatchObject([{ key: 'u1', fish: 'betta', colour: 'mostarda' }])
  })

  it('a streak says how many days, and leaves on a tap', () => {
    const onClose = vi.fn()
    render(<CelebrationScreen celebration={{ kind: 'streak', days: 30 }} me={me} onClose={onClose} onChoose={vi.fn()} />)
    expect(screen.getByRole('dialog', { name: '🔥 30 dias seguidos!' })).toBeInTheDocument()
    expect(screen.getByText('30')).toBeInTheDocument()
    fireEvent.click(screen.getByRole('dialog'))
    expect(onClose).toHaveBeenCalledTimes(1)
  })

  it('an unlock names the achievement, lights the shadow of the fish up, and only then names it and asks', async () => {
    const onClose = vi.fn()
    const onChoose = vi.fn()
    render(<CelebrationScreen celebration={{ kind: 'unlock', fish: 'pufferfish' }} me={me} onClose={onClose} onChoose={onChoose} />)
    expect(screen.getByText(/Antes das 10h em 5 dias/)).toHaveTextContent('Conquista: Antes das 10h em 5 dias')
    expect(cast()).toMatchObject([{ fish: 'pufferfish', shadow: true }])
    // the button that registered was right here a moment ago: nothing to press by accident yet
    expect(screen.queryByRole('button')).toBeNull()

    await pass(1500)
    expect(cast()).toHaveLength(1)
    expect(cast()[0]).not.toHaveProperty('shadow')
    expect(screen.getByRole('heading', { name: 'Baiacu' })).toBeInTheDocument()
    expect(screen.getByText('Novo peixe!')).toBeInTheDocument()

    await pass(10_000)
    expect(onClose).not.toHaveBeenCalled()
    fireEvent.click(screen.getByRole('button', { name: 'Escolher agora' }))
    expect(onChoose).toHaveBeenCalledWith('pufferfish')
    expect(onClose).not.toHaveBeenCalled()
  })

  it('a mystery is a "?" until the moment it is met', async () => {
    render(<CelebrationScreen celebration={{ kind: 'unlock', fish: 'colisa' }} me={me} onClose={vi.fn()} onChoose={vi.fn()} />)
    expect(screen.getByText('?')).toBeInTheDocument()
    expect(cast()).toEqual([])
    await pass(2500)
    expect(cast()).toMatchObject([{ fish: 'colisa' }])
    expect(screen.getByRole('heading', { name: 'Colisa' })).toBeInTheDocument()
  })

  it('Nina takes her time, and comes with Fred', async () => {
    render(<CelebrationScreen celebration={{ kind: 'unlock', fish: 'nina' }} me={me} onClose={vi.fn()} onChoose={vi.fn()} />)
    expect(screen.getByRole('dialog', { name: 'Olha quem chegou! Nina (Big Bilba) e Fred' })).toBeInTheDocument()
    await pass(1500)
    expect(document.querySelector('[data-fish="nina"]')).toBeNull()
    // she is on her way in, and her name waits for her
    await pass(1000)
    expect(document.querySelector('[data-fish="nina"]')).not.toBeNull()
    expect(screen.queryByRole('heading')).toBeNull()
    await pass(2000)
    expect(screen.getByRole('heading', { name: /^Nina \(Big\sBilba\) e Fred$/ })).toBeInTheDocument()
    expect(screen.queryByText('Novo peixe!')).toBeNull()
  })

  it('a tap on the water of an unlock is for the fish; Depois and Escape close it', async () => {
    const onClose = vi.fn()
    render(<CelebrationScreen celebration={{ kind: 'unlock', fish: 'pufferfish' }} me={me} onClose={onClose} onChoose={vi.fn()} />)
    await pass(1500)
    fireEvent.click(screen.getByRole('dialog'))
    expect(onClose).not.toHaveBeenCalled()
    fireEvent.click(screen.getByRole('button', { name: 'Depois' }))
    expect(onClose).toHaveBeenCalledTimes(1)
    fireEvent.keyDown(screen.getByRole('dialog'), { key: 'Escape' })
    expect(onClose).toHaveBeenCalledTimes(2)
  })

  it('an unlock says so when the register also took the lead; nothing else does', () => {
    const { rerender } = render(<CelebrationScreen celebration={{ kind: 'unlock', fish: 'pufferfish' }} me={me} lead onClose={vi.fn()} onChoose={vi.fn()} />)
    expect(screen.getByText('Você está na frente')).toBeInTheDocument()
    rerender(<CelebrationScreen celebration={{ kind: 'record', ml: 4200 }} me={me} lead onClose={vi.fn()} onChoose={vi.fn()} />)
    expect(screen.queryByText('Você está na frente')).toBeNull()
    rerender(<CelebrationScreen celebration={{ kind: 'unlock', fish: 'pufferfish' }} me={me} onClose={vi.fn()} onChoose={vi.fn()} />)
    expect(screen.queryByText('Você está na frente')).toBeNull()
  })
})
