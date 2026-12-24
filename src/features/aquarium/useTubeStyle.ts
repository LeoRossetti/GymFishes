import { useSyncExternalStore } from 'react'
import { readTubeStyle, storeTubeStyle, subscribeScenery, type TubeStyle } from './tubeStyle'

/** The scenery pick and a setter that persists per device (spec M10 §3.7). */
export function useTubeStyle(): { style: TubeStyle; setStyle: (s: TubeStyle) => void } {
  return { style: useSyncExternalStore(subscribeScenery, readTubeStyle), setStyle: storeTubeStyle }
}
