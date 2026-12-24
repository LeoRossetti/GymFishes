import { lazy, Suspense, useRef } from 'react'
import type { NinaHandle } from '@/features/cats/NinaEFred'
import { isNatal } from '@/features/natal/natal'
import { useWorldTap } from '@/features/world/shot'
import { loadNina } from './useMet'

const NinaEFred = lazy(() => loadNina().then((m) => ({ default: m.NinaEFred })))

/** Nina and Fred swim in from the side and stay, in the screen's free water. She answers a finger like everybody. */
export function NinaArrives({ top, bottom, still }: { top: number; bottom: number; still: boolean }) {
  const nina = useRef<NinaHandle>(null)
  useWorldTap((_key, x, y) => void nina.current?.tap(x, y))
  const width = Math.min(430, window.innerWidth)
  return (
    <Suspense>
      <NinaEFred
        ref={nina}
        water={{ left: 0, top, right: width, bottom }}
        size={Math.min(250, width * 0.6, (bottom - top) / 0.9)}
        target={{ x: width / 2, y: (top + bottom) / 2 }}
        still={still}
        hats={isNatal()}
      />
    </Suspense>
  )
}
