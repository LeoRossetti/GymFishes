import { describe, expect, it, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { Stepper } from './Stepper'

function setup(nextDisabled = false) {
  const onPrev = vi.fn()
  const onNext = vi.fn()
  render(
    <Stepper
      label="Julho"
      prevLabel="Anterior"
      nextLabel="Próximo"
      nextDisabled={nextDisabled}
      onPrev={onPrev}
      onNext={onNext}
    />,
  )
  return { onPrev, onNext }
}

describe('Stepper', () => {
  it('shows the label and steps both ways', async () => {
    const { onPrev, onNext } = setup()
    expect(screen.getByText('Julho')).toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: 'Anterior' }))
    await userEvent.click(screen.getByRole('button', { name: 'Próximo' }))
    expect(onPrev).toHaveBeenCalledTimes(1)
    expect(onNext).toHaveBeenCalledTimes(1)
  })

  it('disables the forward arrow on demand', () => {
    setup(true)
    expect(screen.getByRole('button', { name: 'Próximo' })).toBeDisabled()
    expect(screen.getByRole('button', { name: 'Anterior' })).toBeEnabled()
  })

  it('disables the back arrow on demand', () => {
    render(
      <Stepper
        label="Julho"
        prevLabel="Anterior"
        nextLabel="Próximo"
        prevDisabled
        nextDisabled={false}
        onPrev={vi.fn()}
        onNext={vi.fn()}
      />,
    )
    expect(screen.getByRole('button', { name: 'Anterior' })).toBeDisabled()
    expect(screen.getByRole('button', { name: 'Próximo' })).toBeEnabled()
  })

  it('says the new label aloud when it steps', () => {
    setup()
    expect(screen.getByText('Julho')).toHaveAttribute('aria-live', 'polite')
  })

  it('as a title it is a heading, with both arrows after it', () => {
    render(<Stepper title label="Julho" prevLabel="Anterior" nextLabel="Próximo" nextDisabled={false} onPrev={vi.fn()} onNext={vi.fn()} />)
    const heading = screen.getByRole('heading', { level: 2, name: 'Julho' })
    const arrows = screen.getAllByRole('button')
    expect(arrows).toHaveLength(2)
    for (const a of arrows) expect(heading.compareDocumentPosition(a) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
  })
})
