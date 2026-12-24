import { act, render, screen } from '@testing-library/react'
import { QueryClientProvider } from '@tanstack/react-query'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { AuthChangeEvent, Session } from '@supabase/supabase-js'
import { newQueryClient } from '@/lib/queryClient'
import { AuthProvider, useSession } from './AuthProvider'

type Listener = (event: AuthChangeEvent, session: Session | null) => void
const auth = vi.hoisted(() => ({ tell: (() => {}) as Listener }))
vi.mock('@/lib/supabase', () => ({
  supabase: {
    auth: {
      onAuthStateChange: (listener: Listener) => {
        auth.tell = listener
        return { data: { subscription: { unsubscribe: () => {} } } }
      },
    },
  },
}))

const session = { user: { id: 'u1' } } as Session
const KEY = ['entries', 'g1']
const Who = () => <p>{useSession().session?.user.id ?? 'ninguém'}</p>

describe('the copy of the group and the session', () => {
  const client = newQueryClient()
  beforeEach(() => {
    client.setQueryData(KEY, [{ id: 'e1' }])
    render(<QueryClientProvider client={client}><AuthProvider><Who /></AuthProvider></QueryClientProvider>)
  })

  it('stays when the app opens signed in and when the session is renewed', () => {
    act(() => auth.tell('INITIAL_SESSION', session))
    act(() => auth.tell('TOKEN_REFRESHED', session))
    expect(screen.getByText('u1')).toBeInTheDocument()
    expect(client.getQueryData(KEY)).toEqual([{ id: 'e1' }])
  })

  it('goes when they sign out: the next person on this phone finds nothing', () => {
    act(() => auth.tell('INITIAL_SESSION', session))
    act(() => auth.tell('SIGNED_OUT', null))
    expect(screen.getByText('ninguém')).toBeInTheDocument()
    expect(client.getQueryCache().getAll()).toEqual([])
  })
})
