import { useEffect, useSyncExternalStore } from 'react'
import { artNow, loadArt, onArt, type DrawnFish, type FishArt } from './svg'

/** The fish's art, fetched the first time somebody draws it; `undefined` until it is here. */
export function useArt(fish: DrawnFish, colour?: string): FishArt | undefined {
  const now = () => artNow(fish, colour)
  const art = useSyncExternalStore(onArt, now, now)
  useEffect(() => {
    // a file that cannot be fetched leaves the place empty; the next fish to mount asks for it again
    if (!art) loadArt(fish, colour).catch(() => {})
  }, [art, fish, colour])
  return art
}
