// What a fish knows about its water. All in canvas px; the surface moves while someone drinks.
/** Where each of the others is heading, so that nobody chooses the same water. */
export type Spot = { x: number; y: number; r: number; /** Where the fish of this place would land. */ of?: Spot }

export type Pond = {
  left: number
  right: number
  surface: number
  floor: number
  /** Half the tank's depth in px, for how much a turn carries a fish toward the glass or away. */
  depth: number
  /** Spots worth a visit: a rock, a plant, the chest. */
  sights: readonly { x: number; y: number }[]
}

export type Ripple = { kind: 'tap'; x: number; y: number } | { kind: 'food'; x: number; /** Where it floats, if not at the surface. */ y?: number }
export type Bubble = { x: number; y: number; count: number }
