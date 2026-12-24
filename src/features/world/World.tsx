import { useSyncExternalStore } from 'react'
import { Fish } from '@/features/fish/Fish'
import { VIEW_H, VIEW_W } from '@/features/fish/svg/types'
import { depthY } from './depth'
import { currentShot, subscribeShot, type Biome } from './shot'

/** The water's own colours: the only gradient in the app (Mergulho §5). */
const WATER: Record<Biome, string> = {
  rio: 'linear-gradient(#176B79, #13576D 40%, #0F3850)',
  mar: 'linear-gradient(#195C9E, #154B86 40%, #10325A)',
}
const FISH_W = 150
const FISH_H = (FISH_W * VIEW_H) / VIEW_W

/** The water behind the whole app, as a still picture: what shows without WebGL2 and under reduced motion. */
export function World() {
  const shot = useSyncExternalStore(subscribeShot, currentShot)
  return (
    <div aria-hidden="true" className="absolute inset-0 overflow-hidden" style={{ background: WATER[shot?.biome ?? 'rio'] }}>
      {shot?.cast.map(({ key, fish, ml }, i) => (
        <span
          key={key}
          data-swimmer={key}
          className="absolute block"
          style={{
            left: `${8 + ((i * 38) % 60)}%`,
            top: Math.min(shot.bottom - FISH_H, Math.max(shot.top, depthY(ml ?? shot.floorMl * ((i * 0.37) % 1), shot) - FISH_H / 2)),
          }}
        >
          <Fish variant={fish} size={FISH_W} />
        </span>
      ))}
    </div>
  )
}
