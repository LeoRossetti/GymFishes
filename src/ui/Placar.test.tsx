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

  it('works for somebody still alone in the group', () => {
    render(<Placar people={[eu]} />)
    expect(screen.getAllByRole('group')).toHaveLength(1)
  })
})
