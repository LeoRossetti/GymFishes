import { fireEvent, render, screen } from '@testing-library/react'
import { expect, it, vi } from 'vitest'
import { useGrab } from './useGrab'

const onClose = vi.fn()
let began = () => {}
function Head() {
  const { grab, onDragStart } = useGrab()
  began = onDragStart
  return <div {...grab}><button onClick={onClose}>Fechar</button></div>
}

it('a drag that springs back is no tap on the button it began on, which a mouse clicks all the same', () => {
  render(<Head />)
  const button = screen.getByRole('button')
  const click = (detail = 1) => fireEvent.click(button, { detail })
  fireEvent.pointerDown(button)
  began()
  click()
  expect(onClose).not.toHaveBeenCalled()
  // the next tap is one again
  fireEvent.pointerDown(button)
  click()
  expect(onClose).toHaveBeenCalledTimes(1)
  // a finger leaves no click behind: the keyboard is heard after it
  fireEvent.pointerDown(button)
  began()
  click(0)
  expect(onClose).toHaveBeenCalledTimes(2)
})
