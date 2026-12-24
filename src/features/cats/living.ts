import { lazy, type ComponentProps, type ComponentType } from 'react'
import type { NinaEFred } from './NinaEFred'

type Alive = { default: ComponentType<ComponentProps<typeof NinaEFred>> }

export const loadNina = () => import('./NinaEFred')

/** Nina and Fred alive, fetched when somebody has them. If they cannot be, they are not there and the app goes on. */
export const LivingNina = lazy(() =>
  loadNina().then<Alive, Alive>(
    (m) => ({ default: m.NinaEFred }),
    () => ({ default: () => null }),
  ),
)
