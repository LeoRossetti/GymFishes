import { render } from '@testing-library/react'
import { afterEach, expect, it, vi } from 'vitest'
import { PhotoView } from './PhotoView'

afterEach(() => void vi.restoreAllMocks())

it('takes the focus and gives it back without scrolling what is under it', () => {
  const opener = document.body.appendChild(document.createElement('button'))
  opener.focus()
  const focus = vi.spyOn(HTMLElement.prototype, 'focus')
  const { unmount } = render(<PhotoView src="blob:foto" onClose={() => {}} />)
  expect(document.activeElement).toHaveAccessibleName('Fechar foto')
  unmount()
  expect(document.activeElement).toBe(opener)
  expect(focus.mock.calls).toEqual([[{ preventScroll: true }], [{ preventScroll: true }]])
  opener.remove()
})
