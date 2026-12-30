import type { Vector3 } from 'three'

/** The area being looked at. Each camera moves it and the shadows follow it. */
export interface Focus {
  center: Vector3
  radius: number
}
