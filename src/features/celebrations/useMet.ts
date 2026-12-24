import { useEffect, useState } from 'react'
import { isMystery, type FishId } from '@/features/fish/catalog'
import { isDrawn, loadArt } from '@/features/fish/svg'

export const loadNina = () => import('@/features/cats/NinaEFred')

/** ms between the dive and the moment a new fish shows itself. A mystery is worth a longer look. */
const waitFor = (fish: FishId) => (isMystery(fish) ? 1600 : 1100)
/** Nina swims in from the side, and her name waits until she is there. */
const SWIM_IN = 2400
/** A drawing that will not come does not hold the screen. */
const PATIENCE = 4000

const sleep = (ms: number) => new Promise<void>((done) => setTimeout(done, ms))

/** `met` is false while the new fish is still the shadow or the "?" it was in the collection; `named` once its name may show. */
export function useMet(fish: FishId | null, reduced: boolean): { met: boolean; named: boolean } {
  const [met, setMet] = useState(false)
  const [named, setNamed] = useState(false)
  useEffect(() => {
    if (!fish) return
    let gone = false
    const drawing = (isDrawn(fish) ? loadArt(fish) : loadNina()).catch(() => {})
    void Promise.all([sleep(reduced ? 0 : waitFor(fish)), Promise.race([drawing, sleep(PATIENCE)])]).then(async () => {
      if (gone) return
      setMet(true)
      if (fish === 'nina' && !reduced) await sleep(SWIM_IN)
      if (!gone) setNamed(true)
    })
    return () => {
      gone = true
    }
  }, [fish, reduced])
  return { met, named }
}
