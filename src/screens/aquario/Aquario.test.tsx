import { useReducer } from 'react'
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import { act, fireEvent, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { SINCE } from '@/features/fish/catalog'
import { artNow } from '@/features/fish/svg'
import type { UnlockEntry } from '@/features/fish/unlocks'
import { clearShot, currentShot, emitTap, isCovered, scrollNow, setView } from '@/features/world/shot'
import { addDays, dateAtNoon } from '@/lib/dates'
import { renderWithProviders } from '@/test/utils'
import { Aquario } from './Aquario'
import { pageOf, stopOf } from './panorama'

const updateProfile = vi.fn()
const me = vi.hoisted(() => ({ fish: 'guppy', entries: [] as UnlockEntry[] | undefined }))
const sync = vi.hoisted(() => ({ offline: false, stale: false }))
vi.mock('@/features/auth/AuthProvider', () => ({ useSession: () => ({ session: { user: { id: 'u1' } }, loading: false }) }))
vi.mock('@/features/profile/useBootstrap', () => ({
  useBootstrap: () => ({
    data: { profile: { id: 'u1', display_name: 'Leo', fish_variant: me.fish, accent: 'blue' }, groupId: 'g1' },
  }),
}))
vi.mock('@/features/profile/mutations', () => ({ updateProfile: (...args: unknown[]) => updateProfile(...args) }))
vi.mock('@/features/group/queries', () => ({ useMembers: () => ({ data: [] }) }))
vi.mock('@/features/entries/queries', () => ({ useEntries: () => ({ data: me.entries }), useSyncStatus: () => ({ ...sync }) }))

const SECRETS = /Coridora|Colisa|Cascudo|Nina|Fred|corydora|colisa|pleco|nina/
const today = addDays(SINCE, 30)
/** One register a day for the last `days` days, all of them since version 2. */
const run = (days: number): UnlockEntry[] =>
  Array.from({ length: days }, (_, i) => ({ profile_id: 'u1', total_ml: 500, drank_on: addDays(today, -i), deleted_at: null }))
const swimmer = (fish: string) => currentShot()?.cast.find((s) => s.fish === fish)
const tap = (key: string | null) => act(() => emitTap(key, 100, 300))

beforeAll(() => {
  window.innerWidth = 393
  vi.useFakeTimers({ toFake: ['Date'], now: dateAtNoon(today) })
  // jsdom scrolls nothing
  HTMLElement.prototype.scrollTo = function (this: HTMLElement, to?: ScrollToOptions | number) {
    if (typeof to !== 'object') return
    this.scrollLeft = to.left ?? 0
    this.dispatchEvent(new Event('scroll'))
  }
})
afterAll(() => void vi.useRealTimers())
beforeEach(() => {
  clearShot()
  updateProfile.mockReset().mockResolvedValue(undefined)
  Object.assign(me, { fish: 'guppy', entries: [] })
  sync.offline = false
})

describe('Aquário', () => {
  // The first of all: afterwards the drawings are here already.
  it('has every drawing ready, so nobody arrives late', async () => {
    expect(artNow('sailfish')).toBeUndefined()
    renderWithProviders(<Aquario />)
    await waitFor(() => expect(artNow('sailfish')).toBeDefined(), { timeout: 15_000 })
  }, 20_000)

  it('says how many fish are yours and offers the settings', () => {
    renderWithProviders(<Aquario />)
    expect(screen.getByRole('heading', { level: 1, name: 'Aquário' })).toBeInTheDocument()
    expect(screen.getByText('4 de 22 peixes')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Ajustes' })).toHaveAttribute('href', '/aquario/ajustes')
  })

  it('says nothing about them before the registers are here: they would be locked, and then not', () => {
    me.entries = undefined
    renderWithProviders(<Aquario />)
    expect(screen.queryByText(/de 22 peixes/)).toBeNull()
    expect(currentShot()).toBeNull()
  })

  it('every earned fish swims, the older locked ones are shadows, the new ones are not in the water at all', () => {
    renderWithProviders(<Aquario />)
    expect(swimmer('betta')).toMatchObject({ key: 'betta', ml: null })
    expect(swimmer('betta')?.shadow).toBeFalsy()
    expect(swimmer('shark')).toMatchObject({ shadow: true, ml: null })
    for (const fish of ['corydora', 'colisa', 'pleco', 'nina']) expect(swimmer(fish)).toBeUndefined()
  })

  it('the fish you wear keeps your key from the other tabs, and its colour', () => {
    me.fish = 'guppy:azul'
    renderWithProviders(<Aquario />)
    expect(swimmer('guppy')).toMatchObject({ key: 'u1', colour: 'azul' })
  })

  it('opens where your fish lives, and Rio and Mar go to each water', async () => {
    renderWithProviders(<Aquario />)
    expect(currentShot()?.biome).toBe('rio')
    expect(screen.getByRole('button', { name: 'Rio', pressed: true })).toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: 'Mar' }))
    expect(currentShot()?.biome).toBe('mar')
    expect(scrollNow()).toBe(stopOf(3, innerWidth))
    expect(screen.getByRole('button', { name: 'Mar', pressed: true })).toBeInTheDocument()
  })

  it('the water follows the finger at once, and the view keeps the place for when a sheet gives it back', async () => {
    renderWithProviders(<Aquario />)
    const scroller = document.querySelector<HTMLElement>('.panorama')!
    act(() => {
      scroller.scrollLeft = 300
      scroller.dispatchEvent(new Event('scroll'))
    })
    expect(scrollNow()).toBe(300)
    await waitFor(() => expect(currentShot()?.scroll).toBe(300))
  })

  it('the stones lie on the bed: where the water has the camera, also while that is still on its way here', () => {
    act(() => setView(388))
    renderWithProviders(<Aquario />)
    const bed = () => screen.getAllByRole('button', { name: /^Peixe secreto/ })[0]!.parentElement!.style.transform
    expect(bed()).toBe('translate3d(-388px, 0, 0)')
    act(() => setView(120))
    expect(bed()).toBe('translate3d(-120px, 0, 0)')
    act(() => setView(0))
    expect(bed()).toBe('translate3d(0px, 0, 0)')
  })

  it('lets go of a page once a finger has clearly left it, so that a thumb swipe turns it', async () => {
    renderWithProviders(<Aquario />)
    const scroller = document.querySelector<HTMLElement>('.panorama')!
    const to = (left: number) => act(() => { scroller.scrollLeft = left; scroller.dispatchEvent(new Event('scroll')) })
    const holds = () => [...scroller.querySelectorAll('[data-stop]')].map((s) => s.classList.contains('snap-start'))
    to(stopOf(1, innerWidth))
    await waitFor(() => expect(currentShot()?.scroll).toBe(stopOf(1, innerWidth)))
    to(stopOf(1, innerWidth) + 40)
    expect(holds()).toEqual([true, true, true, true, true, true])
    to(stopOf(1, innerWidth) - 90)
    expect(holds()).toEqual([true, false, true, true, true, true])
    // held still half way it is still the page it came from
    await waitFor(() => expect(currentShot()?.scroll).toBe(stopOf(1, innerWidth) - 90))
    to(stopOf(1, innerWidth) - 95)
    expect(holds()).toEqual([true, false, true, true, true, true])
    to(stopOf(1, innerWidth) + 10)
    expect(holds()).toEqual([true, true, true, true, true, true])
    to(stopOf(2, innerWidth))
    await waitFor(() => expect(currentShot()?.scroll).toBe(stopOf(2, innerWidth)))
    expect(holds()).toEqual([true, true, true, true, true, true])
  })

  it('keeps every page while it glides by itself, and one the finger turned back to', () => {
    renderWithProviders(<Aquario />)
    const scroller = document.querySelector<HTMLElement>('.panorama')!
    const to = (left: number) => act(() => { scroller.scrollLeft = left; scroller.dispatchEvent(new Event('scroll')) })
    const holds = () => [...scroller.querySelectorAll('[data-stop]')].map((s) => s.classList.contains('snap-start'))
    const [all, notTheFirst] = [Array(6).fill(true), [false, true, true, true, true, true]]
    // on the way to the sea: a page less on the way there would stop it wherever it is
    scroller.scrollTo = () => {}
    fireEvent.click(screen.getByRole('button', { name: 'Mar' }))
    to(200)
    expect(holds()).toEqual(all)
    fireEvent.pointerDown(scroller)
    to(210)
    expect(holds()).toEqual(notTheFirst)
    to(190)
    expect(holds()).toEqual(all)
    to(180)
    expect(holds()).toEqual(all)
    to(200)
    expect(holds()).toEqual(notTheFirst)
  })

  it.each(['whale', 'pirarucu', 'guppy'] as const)('opens on the page of your fish: %s', (fish) => {
    me.fish = fish
    renderWithProviders(<Aquario />)
    expect(currentShot()?.scroll).toBe(stopOf(pageOf(fish), innerWidth))
    expect(swimmer(fish)?.tank?.left).toBe(currentShot()?.scroll)
  })

  it('each fish has one page to swim in, and each water shows how many it has and which is in front', async () => {
    renderWithProviders(<Aquario />)
    for (const s of currentShot()!.cast) expect(s.tank).toBeDefined()
    const marks = (water: string) => [...screen.getByRole('button', { name: water }).querySelectorAll('[data-page]')].map((m) => m.getAttribute('data-page'))
    expect(marks('Rio')).toEqual(['here', '', ''])
    expect(marks('Mar')).toEqual(['', '', ''])
    await userEvent.click(screen.getByRole('button', { name: 'Mar' }))
    expect(marks('Mar')).toEqual(['here', '', ''])
    expect(marks('Rio')).toEqual(['', '', ''])
  })

  it('shows the offline pill', () => {
    sync.offline = true
    renderWithProviders(<Aquario />)
    expect(screen.getByText('Sem conexão')).toBeInTheDocument()
  })
})

describe('touching a fish', () => {
  it('brings it to the front with its name, how it was earned, and puts it on', async () => {
    renderWithProviders(<Aquario />)
    tap('betta')
    const sheet = screen.getByRole('dialog', { name: 'Betta' })
    expect(sheet).toHaveTextContent('Com você desde o começo')
    expect(swimmer('betta')?.size).toBeGreaterThan(180)
    expect(swimmer('goldfish')?.size).toBeUndefined()
    await userEvent.click(within(sheet).getByRole('button', { name: 'Usar este peixe' }))
    expect(updateProfile).toHaveBeenCalledWith('u1', { fish_variant: 'betta' })
  })

  it('once it is on, its sheet says it is yours', async () => {
    let again = () => {}
    const App = () => {
      again = useReducer((n: number) => n + 1, 0)[1]
      return <Aquario />
    }
    renderWithProviders(<App />)
    tap('betta')
    await userEvent.click(screen.getByRole('button', { name: 'Usar este peixe' }))
    me.fish = 'betta'
    act(() => again())
    expect(screen.getByRole('dialog', { name: 'Betta' })).toHaveTextContent('Seu peixe')
  })

  it('shows a colour on the fish as soon as it is touched, and saves it with the fish', async () => {
    renderWithProviders(<Aquario />)
    tap('betta')
    await userEvent.click(screen.getByRole('button', { name: 'Mostarda' }))
    expect(swimmer('betta')).toMatchObject({ colour: 'mostarda' })
    await userEvent.click(screen.getByRole('button', { name: 'Usar este peixe' }))
    expect(updateProfile).toHaveBeenCalledWith('u1', { fish_variant: 'betta:mostarda' })
  })

  it('your own fish says so, and only another colour gives something to save', async () => {
    renderWithProviders(<Aquario />)
    tap('u1')
    const sheet = screen.getByRole('dialog', { name: 'Guppy' })
    expect(sheet).toHaveTextContent('Seu peixe')
    expect(within(sheet).queryByRole('button', { name: /Usar/ })).toBeNull()
    await userEvent.click(within(sheet).getByRole('button', { name: 'Azul' }))
    await userEvent.click(within(sheet).getByRole('button', { name: 'Usar esta cor' }))
    expect(updateProfile).toHaveBeenCalledWith('u1', { fish_variant: 'guppy:azul' })
  })

  it('a locked one says how to earn it and how far you are, and cannot be used', () => {
    me.entries = run(3)
    renderWithProviders(<Aquario />)
    tap('pirarucu')
    const sheet = screen.getByRole('dialog', { name: 'Pirarucu' })
    expect(sheet).toHaveTextContent('Sequência de 14 dias')
    expect(sheet).toHaveTextContent('3 de 14')
    expect(within(sheet).queryByRole('button', { name: /Usar/ })).toBeNull()
  })

  it('says when saving failed', async () => {
    updateProfile.mockRejectedValueOnce(new Error('down'))
    renderWithProviders(<Aquario />)
    tap('betta')
    await userEvent.click(screen.getByRole('button', { name: 'Usar este peixe' }))
    expect(await screen.findByRole('alert')).toHaveTextContent('Algo deu errado. Tente de novo.')
  })

  it('another fish touched takes its place; the water, the X and Escape close it', async () => {
    renderWithProviders(<Aquario />)
    tap('betta')
    tap('neon')
    expect(screen.getByRole('dialog', { name: 'Neon' })).toBeInTheDocument()
    tap(null)
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())
    expect(swimmer('neon')?.size).toBeUndefined()
    tap('neon')
    await userEvent.keyboard('{Escape}')
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())
  })
})

describe('the secrets', () => {
  it('lie on the river bed as "?" and tell only how to find out', async () => {
    me.entries = run(1)
    renderWithProviders(<Aquario />)
    const stones = screen.getAllByRole('button', { name: /Peixe secreto/ })
    expect(stones).toHaveLength(4)
    await userEvent.click(stones[0]!)
    const sheet = screen.getByRole('dialog', { name: 'Peixe secreto' })
    expect(sheet).toHaveTextContent('2 dias com registro')
    expect(sheet).toHaveTextContent('1 de 2')
  })

  it('no name or id of theirs is anywhere on the page, not even in the list', async () => {
    renderWithProviders(<Aquario />)
    await userEvent.click(screen.getByRole('button', { name: 'Conquistas' }))
    expect(document.body.innerHTML).not.toMatch(SECRETS)
  })

  it('one that is earned leaves its stone and swims', () => {
    me.entries = run(2)
    renderWithProviders(<Aquario />)
    expect(screen.getAllByRole('button', { name: /Peixe secreto/ })).toHaveLength(3)
    expect(swimmer('corydora')).toMatchObject({ ml: null })
  })
})

describe('Conquistas', () => {
  const open = async () => {
    renderWithProviders(<Aquario />)
    await userEvent.click(screen.getByRole('button', { name: 'Conquistas' }))
    return screen.getByRole('dialog', { name: 'Conquistas' })
  }

  it('the chest opens the whole collection: the closest first, then the river and the sea', async () => {
    me.entries = run(4)
    const list = await open()
    expect(list).toHaveTextContent('6 de 22')
    const close = within(list).getByRole('region', { name: 'Quase lá' })
    expect(within(close).getAllByRole('listitem')).toHaveLength(3)
    const rio = within(within(list).getByRole('region', { name: 'Rio' })).getAllByRole('listitem')
    const mar = within(within(list).getByRole('region', { name: 'Mar' })).getAllByRole('listitem')
    expect(rio.length + mar.length).toBe(22)
  })

  it('says of each one whether it is earned, and how far it is', async () => {
    me.entries = run(4)
    const list = await open()
    const rio = within(within(list).getByRole('region', { name: 'Rio' }))
    const mar = within(within(list).getByRole('region', { name: 'Mar' }))
    expect(rio.getByRole('button', { name: /^Guppy/ })).toHaveTextContent('Seu peixe')
    expect(rio.getByRole('button', { name: /^Betta/ })).toHaveAccessibleName(/Conquistado/)
    expect(mar.getByRole('button', { name: /^Peixe-palhaço/ })).toHaveAccessibleName(/Conquistado/)
    expect(mar.getByRole('button', { name: /^Tubarão/ })).toHaveTextContent('2 de 150')
  })

  it('does not call it close before the first register', async () => {
    const list = await open()
    expect(within(list).getByRole('region', { name: 'Para começar' })).toBeInTheDocument()
  })

  it('a fish touched in the list comes to the glass; closing it brings the list back', async () => {
    const list = await open()
    await userEvent.click(within(list).getByRole('button', { name: /^Tubarão/ }))
    const sheet = await screen.findByRole('dialog', { name: 'Tubarão' })
    expect(scrollNow()).toBe(stopOf(pageOf('shark'), innerWidth))
    await userEvent.click(within(sheet).getByRole('button', { name: 'Fechar' }))
    expect(await screen.findByRole('dialog', { name: 'Conquistas' })).toBeInTheDocument()
  })

  it('the water under it need not move, until something of it shows again', async () => {
    const list = await open()
    expect(isCovered()).toBe(false)
    await waitFor(() => expect(isCovered()).toBe(true), { timeout: 3000 })
    await userEvent.click(within(list).getByRole('button', { name: /^Tubarão/ }))
    await waitFor(() => expect(isCovered()).toBe(false))
    await userEvent.click(within(await screen.findByRole('dialog', { name: 'Tubarão' })).getByRole('button', { name: 'Fechar' }))
    await waitFor(() => expect(isCovered()).toBe(true), { timeout: 3000 })
    await userEvent.click(within(list).getByRole('button', { name: 'Fechar' }))
    await waitFor(() => expect(isCovered()).toBe(false))
  })

  it('from the list, too, another fish touched takes its place and the water closes it', async () => {
    const list = await open()
    await userEvent.click(within(list).getByRole('button', { name: /^Tubarão/ }))
    await screen.findByRole('dialog', { name: 'Tubarão' })
    tap('tuna')
    expect(await screen.findByRole('dialog', { name: 'Atum' })).toBeInTheDocument()
    tap(null)
    expect(await screen.findByRole('dialog', { name: 'Conquistas' })).toBeInTheDocument()
    await waitFor(() => expect(screen.queryByRole('dialog', { name: 'Atum' })).toBeNull())
    // the click of that very tap lands on the list that is back, and is not meant for it
    const scrim = document.querySelector<HTMLElement>('[aria-hidden="true"].fixed')!
    fireEvent.click(scrim)
    expect(screen.getByRole('dialog', { name: 'Conquistas' })).toBeInTheDocument()
    await userEvent.click(scrim)
    await waitFor(() => expect(screen.queryByRole('dialog', { name: 'Conquistas' })).toBeNull())
  })
})
