import { render, screen, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { Placar } from './Placar'

const eu = { id: 'u1', name: 'Você', accent: 'blue', ml: 1250 }
const ana = { id: 'u2', name: 'Ana', accent: 'pink', ml: 1500 }

describe('Placar', () => {
  it('puts each name with its amount', () => {
    render(<Placar people={[eu, ana]} />)
    const [mine, hers] = screen.getAllByRole('group')
    expect(within(mine!).getByText('Você')).toBeInTheDocument()
    expect(mine).toHaveTextContent('1,25 L')
    expect(hers).toHaveTextContent('Ana')
    expect(hers).toHaveTextContent('1,5 L')
  })

  it('says each side in one breath to a screen reader', () => {
    render(<Placar people={[eu, ana]} />)
    expect(screen.getByRole('group', { name: 'Você: 1,25 L' })).toBeInTheDocument()
  })

  it('shows the sentence only when there is one', () => {
    const { rerender, container } = render(<Placar people={[eu, ana]} line="Ana está 250 ml na frente" />)
    expect(screen.getByText('Ana está 250 ml na frente')).toBeInTheDocument()
    rerender(<Placar people={[eu, ana]} line={null} />)
    expect(container.querySelector('p')).toBeNull()
  })

  it('makes the number of whoever is ahead the bigger one, and neither in a tie', () => {
    const { rerender } = render(<Placar people={[eu, ana]} />)
    const ahead = () => screen.getAllByRole('group').map((g) => g.hasAttribute('data-ahead'))
    expect(ahead()).toEqual([false, true])
    rerender(<Placar people={[{ ...eu, ml: 1500 }, ana]} />)
    expect(ahead()).toEqual([false, false])
    rerender(<Placar people={[{ ...eu, ml: 0 }, { ...ana, ml: 0 }]} />)
    expect(ahead()).toEqual([false, false])
  })

  it('takes a new leader without growing the number while nobody sees it', () => {
    const { rerender } = render(<Placar people={[eu, ana]} still />)
    const mine = () => screen.getAllByRole('group')[0]!.lastElementChild
    expect(mine()).not.toHaveClass('transition-transform')
    rerender(<Placar people={[eu, ana]} />)
    expect(mine()).toHaveClass('transition-transform')
  })

  it('sets both numbers smaller together as the longer one grows, so they never meet', () => {
    const sizes = (mine: number, hers: number) => {
      const { unmount } = render(<Placar people={[{ ...eu, ml: mine }, { ...ana, ml: hers }]} />)
      const px = screen.getAllByRole('group').map((g) => parseFloat(getComputedStyle(g.lastElementChild!).fontSize))
      unmount()
      return px
    }
    expect(sizes(1250, 1500)).toEqual([48, 48])
    expect(sizes(123_400, 1500)).toEqual([38, 38])
    const [mine, hers] = sizes(3_784_200, 3_218_600)
    expect(mine).toBe(hers)
    expect(mine).toBeLessThan(38)
  })

  it('puts the status under the sentence, and takes no line when it says nothing', () => {
    const Silent = () => null
    const { rerender } = render(<Placar people={[eu, ana]} line="Empate técnico" status={<span role="status">Sem conexão</span>} />)
    expect(screen.getByText('Empate técnico').compareDocumentPosition(screen.getByRole('status')) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
    const row = screen.getByRole('status').parentElement
    expect(row).toHaveClass('empty:hidden')
    rerender(<Placar people={[eu, ana]} line="Empate técnico" status={<Silent />} />)
    expect(row).toBeEmptyDOMElement()
  })

  it('works for somebody still alone in the group', () => {
    render(<Placar people={[eu]} />)
    expect(screen.getAllByRole('group')).toHaveLength(1)
    expect(screen.getByRole('group')).not.toHaveAttribute('data-ahead')
  })
})
