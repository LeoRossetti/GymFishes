import type { ReactNode } from 'react'
import { STARTERS } from '@/features/fish/catalog'
import { useShot, type Swimmer } from '@/features/world/shot'
import { Shore } from '@/ui/Shore'
import { useFreeWater } from '@/ui/useFreeWater'

/** The four anybody may start with. */
export const EVERYONE: Swimmer[] = STARTERS.map((fish) => ({ key: fish, fish, ml: null }))

type Props = {
  /** Over the water. */
  title?: string
  cast?: Swimmer[]
  children: ReactNode
}

/** Before the app has a day to show: open water with the starters in it, and one thing to do on the shore. */
export function Waterfront({ title, cast = EVERYONE, children }: Props) {
  const { headRef, shoreRef, top, bottom } = useFreeWater()
  useShot({ biome: 'rio', top, bottom, floorMl: 2000, cast })
  return (
    <div className="flex min-h-full shrink-0 grow flex-col">
      <div ref={headRef} className={title ? 'px-5 pt-5 pb-3' : 'pt-5'}>
        {title ? <h1 className="text-[44px] leading-[48px] font-extrabold tracking-[-0.02em]">{title}</h1> : null}
      </div>
      <div className="min-h-[180px] flex-1" />
      <Shore ref={shoreRef} className="shrink-0 pt-4 pb-[calc(20px+env(safe-area-inset-bottom))]">
        {children}
      </Shore>
    </div>
  )
}

/** What went wrong with the whole form, over its button. */
export function Failure({ children }: { children: ReactNode }) {
  return (
    <p role="alert" className="mb-4 text-[15px] leading-5 font-bold text-danger">
      {children}
    </p>
  )
}
