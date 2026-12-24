import { useLayoutEffect, useState } from 'react'
import { useIsPresent } from 'motion/react'
import { useShot, type Shot } from '@/features/world/shot'

/**
 * What a layer over a screen wants of the water, for layers inside `AnimatePresence`: it lets go with the first frame
 * of the way out, so the fish are the screen's again while the layer still leaves. And it asks only once the layer has
 * measured its free water: whoever is new would be put at the top of the screen.
 */
export function Water(shot: Shot) {
  const [measured, setMeasured] = useState(false)
  useLayoutEffect(() => setMeasured(true), [])
  return useIsPresent() && measured ? <Held {...shot} /> : null
}

function Held(shot: Shot) {
  useShot(shot)
  return null
}
