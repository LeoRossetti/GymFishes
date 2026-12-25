import { useCallback, useLayoutEffect, useRef, useState, type RefObject } from 'react'
import { motion, useIsPresent, useReducedMotion } from 'motion/react'
import { useLocation } from 'react-router'
import { useBottles } from '@/features/bottles/queries'
import { useCelebrations } from '@/features/celebrations/CelebrationProvider'
import { upsertEntry, type Entry } from '@/features/entries/cache'
import { useEntryOps } from '@/features/entries/mutations'
import { useGroupData } from '@/features/group/useGroupData'
import { pour, useLanded } from '@/features/world/pour'
import { currentShot, feed, setLift } from '@/features/world/shot'
import { roomFor } from '@/features/world/squeeze'
import { GLASS_ML } from '@/lib/calendar'
import { describeComposition, totalMl } from '@/lib/composition'
import { dayKey } from '@/lib/dates'
import { formatDateLong, formatTime, formatVolume } from '@/lib/format'
import { MAX_ML } from '@/lib/keypad'
import { STRINGS } from '@/lib/strings'
import { Amount } from '@/ui/Amount'
import { Button } from '@/ui/Button'
import { Clear, Glass, Keys } from '@/ui/icons'
import { Placar } from '@/ui/Placar'
import { Shore } from '@/ui/Shore'
import { useFreeWater } from '@/ui/useFreeWater'
import { useGrab } from '@/ui/useGrab'
import { Water } from '@/ui/Water'
import { Keypad, QuickAmounts } from './AmountPad'
import { BottleShelf } from './BottleShelf'
import { draftItems } from './draft'
import { Extras, NoteField } from './Extras'
import { landing } from './landing'
import { NewBottle } from './NewBottle'
import { shouldCloseSheet } from './sheetGesture'
import { submitDraft } from './submit'
import { useDraft, type Kept } from './useDraft'

type Props = { entry: Entry | undefined; kept: RefObject<Kept | null>; onClose: () => void }

/** All of the sheet and the wave over it under the screen. */
const UNDER = '110%'
const RISE = { duration: 0.42, ease: [0.32, 0.72, 0, 1] } as const
const LEAVE = { duration: 0.26, ease: [0.32, 0.72, 0, 1] } as const
const FADE = { duration: 0.12, ease: 'easeOut' } as const

/**
 * The add sheet (Mergulho §4.2): it comes up from below and the river makes room for it in the same movement, with the
 * placar already counting what you type and your ghost where it will land.
 */
export function RegisterSheet({ entry, kept, onClose }: Props) {
  const { userId, groupId, members, entries } = useGroupData()
  /** On its way out it goes on showing where the water will take you, until it has. */
  const landed = useLanded(entries)
  const bottles = useBottles(userId)
  const ops = useEntryOps(groupId ?? '', userId ?? '')
  const { celebrate } = useCelebrations()
  const { draft, dispatch, finish } = useDraft(entry, kept)
  const [developing, setDeveloping] = useState(false)
  const [zone, setZone] = useState<'garrafas' | 'teclado' | 'nota' | 'nova'>('garrafas')
  const { headRef, shoreRef, top, bottom: shore } = useFreeWater()
  // the river keeps the floor it had: another one would fall into place at every register, long after the sheet has gone
  const [was] = useState(currentShot)
  const bottom = was?.bottom ?? shore
  const reduced = useReducedMotion() ?? false
  /** How far the sheet is under its place just now: `motion` says it in px, or in its own heights. */
  const below = useRef<string | number>(reduced ? 0 : UNDER)
  const lift = useCallback(() => {
    const height = shoreRef.current?.offsetHeight ?? 0
    const px = typeof below.current === 'number' ? below.current : (parseFloat(below.current) / 100) * height
    setLift('sheet', roomFor(bottom - shore - px, { top, bottom }), bottom)
  }, [top, bottom, shore, shoreRef])
  useLayoutEffect(() => {
    lift()
    return () => setLift('sheet', null)
  }, [lift])
  const handle = useRef<HTMLButtonElement>(null)
  // not `autoFocus`: the handle is still under the screen, and the browser would scroll the sheet, water and all, up to it
  useLayoutEffect(() => handle.current?.focus({ preventScroll: true }), [])
  const submitted = useRef(false)
  const saved = useRef<string>(undefined)
  const leaving = !useIsPresent()
  const { controls, onDragStart, grab } = useGrab()
  // On Hoje the same placar is already there; elsewhere it fades in over what it replaces.
  const onHoje = useLocation().pathname === '/hoje'

  const now = new Date()
  const items = draftItems(draft)
  const total = totalMl(items)
  const canSave = total >= 1 && total <= MAX_ML && Boolean(userId) && Boolean(groupId) && !developing
  const { people, cast, biome, line } = landing({ members, userId: userId ?? '', entries: landed, at: draft.drankAt, now, ml: landed.some((e) => e.id === saved.current) ? 0 : total, entry })
  const hora = formatTime(draft.drankAt)
  const when = !draft.drankAtEdited
    ? STRINGS.registrar.agora(hora)
    : dayKey(draft.drankAt) === dayKey(now)
      ? STRINGS.registrar.hojeAs(hora)
      : STRINGS.registrar.diaEHora(formatDateLong(draft.drankAt), hora)
  const hint = total > MAX_ML ? STRINGS.registrar.maximo(formatVolume(MAX_ML)) : total === 0 ? STRINGS.registrar.quanto : items.some((i) => i.kind === 'bottle') ? describeComposition(items) : null

  function submit() {
    if (!canSave || !userId || submitted.current) return
    submitted.current = true
    const inserted = submitDraft(ops, userId, draft, entry)
    finish()
    if (inserted) {
      saved.current = inserted.id
      // nothing under a celebration: that is the reward, and the fish is needed there
      const today = inserted.drank_on === dayKey(now)
      if (!celebrate(entries, upsertEntry(entries, inserted)) && !(today && pour(total))) feed(userId)
    }
    onClose()
  }

  const save = entry ? STRINGS.registrar.salvarAlteracoes : total > 0 ? STRINGS.registrar.registrar(formatVolume(total)) : STRINGS.registrar.registrarVazio
  const toggle = (to: typeof zone) => setZone((z) => (z === to ? 'garrafas' : to))
  const pull = { ...grab, style: { touchAction: 'none' } } as const

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={STRINGS.nav.registrarAgua}
      onKeyDown={(e) => {
        if (e.key === 'Escape') onClose()
      }}
      // on its way out it is only a picture: a tap is for the screen that is back
      className={`absolute inset-0 z-40 flex flex-col overflow-hidden ${leaving ? 'pointer-events-none' : ''}`}
    >
      <Water biome={biome} top={top} bottom={bottom} cast={cast} fullMl={Math.max(GLASS_ML, ...cast.map((s) => s.ml ?? 0))} scale drunk={was?.drunk} />
      <motion.div ref={headRef} initial={{ opacity: onHoje ? 1 : 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.2, ease: 'easeOut' }}>
        <Placar people={people} line={line} />
        <p className="mt-1 pb-3 text-center text-[15px] leading-5 font-medium">{when}</p>
      </motion.div>
      <button type="button" data-testid="agua" aria-hidden="true" tabIndex={-1} onClick={onClose} className="min-h-0 flex-1" />
      <div ref={shoreRef} data-sheet className="shrink-0">
        <motion.div
          initial={reduced ? { opacity: 0 } : { y: UNDER }}
          animate={{ y: 0, opacity: 1 }}
          exit={reduced ? { opacity: 0, transition: FADE } : { y: UNDER, transition: LEAVE }}
          transition={reduced ? FADE : RISE}
          onUpdate={({ y }) => {
            below.current = y ?? 0
            lift()
          }}
          drag="y"
          dragListener={false}
          dragControls={controls}
          dragConstraints={{ top: 0, bottom: 0 }}
          dragElastic={{ top: 0.06, bottom: 1 }}
          onDragStart={onDragStart}
          onDragEnd={(_e, info) => {
            if (shouldCloseSheet(info.offset.y, info.velocity.y)) onClose()
          }}
        >
          {/* The shadow is more ground, for a pull past the top. */}
          <Shore className="shadow-[0_60px_0_0_var(--color-bg)]">
            <button ref={handle} type="button" aria-label={STRINGS.registrar.fechar} onClick={onClose} {...pull} className="relative z-10 mx-auto -mb-5 flex h-11 w-24 items-start justify-center pt-2.5">
              <span className="h-1 w-9 rounded-full bg-line" />
            </button>
            {zone === 'nova' && userId ? (
              <NewBottle
                userId={userId}
                onBack={() => setZone('garrafas')}
                onCreated={(b) => {
                  dispatch({ type: 'tapBottle', name: b.name, volume_ml: b.volume_ml })
                  setZone('garrafas')
                }}
              />
            ) : (
              <>
                <div className="grid grid-cols-[44px_1fr_44px] items-center" {...pull}>
                  <button
                    type="button"
                    aria-label={zone === 'teclado' ? STRINGS.registrar.garrafas : STRINGS.registrar.teclado}
                    onClick={() => toggle('teclado')}
                    className="-ml-2.5 flex size-11 items-center justify-center rounded-control text-ink-2 active:bg-surface-2"
                  >
                    {zone === 'teclado' ? <Glass /> : <Keys />}
                  </button>
                  <button
                    type="button"
                    data-testid="total"
                    aria-hidden="true"
                    tabIndex={-1}
                    onClick={() => toggle('teclado')}
                    className="h-12 text-center text-[44px] leading-[48px] font-extrabold tracking-[-0.03em]"
                  >
                    <Amount ml={total} unit={0.55} />
                  </button>
                  {total > 0 ? (
                    <button type="button" aria-label={STRINGS.registrar.limpar} onClick={() => dispatch({ type: 'clear' })} className="-mr-2.5 flex size-11 items-center justify-center rounded-control text-ink-2 active:bg-surface-2">
                      <Clear />
                    </button>
                  ) : null}
                </div>
                <p className={`h-6 truncate text-center text-[15px] leading-6 font-medium ${total > MAX_ML ? 'text-streak' : 'text-ink-2'}`}>{hint}</p>
                <div className="mt-2 flex h-[192px] flex-col justify-between">
                  {zone === 'teclado' ? (
                    <Keypad dispatch={dispatch} />
                  ) : zone === 'nota' ? (
                    <NoteField draft={draft} dispatch={dispatch} />
                  ) : (
                    <>
                      <BottleShelf bottles={bottles.data ?? []} draft={draft} dispatch={dispatch} onNew={() => setZone('nova')} />
                      <QuickAmounts dispatch={dispatch} />
                    </>
                  )}
                </div>
                <div className="mt-3 -ml-2.5 flex items-center">
                  <Extras draft={draft} dispatch={dispatch} entry={entry} onDeveloping={setDeveloping} noting={zone === 'nota'} onNote={() => toggle('nota')} />
                  <Button disabled={!canSave} onClick={submit} className="ml-3 min-w-0 flex-1">
                    {developing && total > 0 ? STRINGS.registrar.preparandoFoto : save}
                  </Button>
                </div>
              </>
            )}
            <div style={{ height: 'max(16px, calc(env(safe-area-inset-bottom, 0px) + 4px))' }} />
          </Shore>
        </motion.div>
      </div>
    </div>
  )
}
