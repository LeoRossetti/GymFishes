import { Suspense } from 'react'
import { render, screen } from '@testing-library/react'
import { expect, it, vi } from 'vitest'
import { LivingNina } from './living'

vi.mock('./NinaEFred', () => {
  throw new Error('no connection')
})

it('the app goes on without her when her file cannot be fetched', async () => {
  render(
    <Suspense fallback={<p>a caminho</p>}>
      <LivingNina water={{ left: 0, top: 0, right: 300, bottom: 400 }} size={100} target={{ x: 100, y: 100 }} />
      <p>o app</p>
    </Suspense>,
  )
  expect(await screen.findByText('o app')).toBeInTheDocument()
})
