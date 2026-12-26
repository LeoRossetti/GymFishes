import { beforeEach, describe, expect, it, vi } from 'vitest'
import { fireEvent, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { clearShot, currentShot } from '@/features/world/shot'
import { isWelcomed, rememberWelcome } from './seen'
import { Welcome } from './Welcome'

const me = { key: 'u1', fish: 'tambaqui', colour: undefined } as const
const next = () => userEvent.click(screen.getByRole('button', { name: 'Próximo' }))
const shown = () => screen.getByRole('heading').textContent

describe('Welcome', () => {
  beforeEach(() => {
    clearShot()
    localStorage.clear()
  })

  it('says one thing at a time: the water, the "?" stones, how to change fish, where the rest is', async () => {
    render(<Welcome me={me} onClose={() => {}} />)
    expect(shown()).toBe('Boas-vindas ao novo GymFishes!')
    await next()
    expect(shown()).toBe('Pedra com ? é peixe novo')
    await next()
    expect(shown()).toBe('Como trocar de peixe')
    await next()
    expect(shown()).toBe('Onde fica o resto')
    expect(screen.queryByRole('button', { name: 'Próximo' })).toBeNull()
  })

  it('ends in the Aquário, or just closes', async () => {
    const onClose = vi.fn()
    render(<Welcome me={me} onClose={onClose} />)
    for (let i = 0; i < 3; i++) await next()
    await userEvent.click(screen.getByRole('button', { name: 'Ir para o Aquário' }))
    expect(onClose).toHaveBeenLastCalledWith(true)
    await userEvent.click(screen.getByRole('button', { name: 'Fechar' }))
    expect(onClose).toHaveBeenLastCalledWith(false)
  })

  it('can be skipped, with the button or Escape', async () => {
    const onClose = vi.fn()
    render(<Welcome me={me} onClose={onClose} />)
    await userEvent.click(screen.getByRole('button', { name: 'Pular' }))
    expect(onClose).toHaveBeenLastCalledWith(false)
    await userEvent.keyboard('{Escape}')
    expect(onClose).toHaveBeenCalledTimes(2)
  })

  it('goes back and forth under a finger, never past the ends', () => {
    render(<Welcome me={me} onClose={() => {}} />)
    const page = screen.getByRole('dialog')
    const swipe = (from: number, to: number) => {
      fireEvent.pointerDown(page, { clientX: from, clientY: 300, isPrimary: true })
      fireEvent.pointerUp(page, { clientX: to, clientY: 304, isPrimary: true })
    }
    swipe(100, 300)
    expect(shown()).toBe('Boas-vindas ao novo GymFishes!')
    swipe(300, 100)
    expect(shown()).toBe('Pedra com ? é peixe novo')
    swipe(100, 300)
    expect(shown()).toBe('Boas-vindas ao novo GymFishes!')
  })

  it('has your own fish in the water, and a dark one beside the stones', async () => {
    render(<Welcome me={me} onClose={() => {}} />)
    expect(currentShot()?.cast.map((f) => f.key)).toEqual(['u1'])
    await next()
    expect(currentShot()?.cast.map((f) => f.shadow)).toEqual([true])
    await next()
    expect(currentShot()?.cast.map((f) => f.key)).toEqual(['u1'])
  })

  it('is remembered on this phone', () => {
    expect(isWelcomed()).toBe(false)
    rememberWelcome()
    expect(isWelcomed()).toBe(true)
  })
})
