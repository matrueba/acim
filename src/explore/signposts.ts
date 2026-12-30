import type { Vec3 } from '../world/data.ts'

/** A direction sign at a crossroads: it does not mark a place, it says which way it is. */
export interface Signpost {
  id: string
  text: string
  /** Foot of the sign. */
  at: Vec3
  /** A point further along the road it refers to. */
  towards: Vec3
  /** Place it leads to when clicked. */
  placeId: string
}

export const signposts: Signpost[] = [
  {
    id: 'signpost-palancar',
    text: 'El Palancar',
    // By the cemetery, where the road to the village and the one to the convent split.
    at: [331, 7, -450],
    towards: [387, 14.6, -374],
    placeId: 'convento',
  },
]
