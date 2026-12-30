import { MathUtils, Spherical, Vector3 } from 'three'
import type { Place, SceneData, Vec3 } from '../world/data.ts'

/** An aerial shot: what it looks at, from how far and at which angles. */
export interface Shot {
  target: Vector3
  distance: number
  /** From the vertical: 0 is looking straight down. */
  polar: number
  /** Around the target, 0 is seeing it from the south. */
  azimuth: number
}

/** The tour starts here: the cemetery is the way into the village. */
const ENTRANCE = 'cementerio'

export function openingShot(places: Place[], scene: SceneData): Shot {
  const center = new Vector3(...scene.flight.center)
  const entrance = places.find(({ id }) => id === ENTRANCE)
  const start = entrance ? new Vector3(...entrance.flight.target) : center.clone().add(new Vector3(1, 0, -1))
  const outwards = start.clone().sub(center)

  return {
    // A little past the cemetery, to have the road and the village in the background.
    target: start.clone().lerp(center, 0.2),
    distance: 290,
    polar: MathUtils.degToRad(65),
    azimuth: Math.atan2(outwards.x, outwards.z),
  }
}

const sphere = new Spherical()
const offset = new Vector3()

export function shotFrom(camera: Vector3 | Vec3, target: Vector3 | Vec3): Shot {
  const lookAt = new Vector3(...target)
  sphere.setFromVector3(offset.set(...(camera as Vec3)).sub(lookAt))
  return { target: lookAt, distance: sphere.radius, polar: sphere.phi, azimuth: sphere.theta }
}

export function applyShot({ target, distance, polar, azimuth }: Shot, camera: Vector3) {
  return camera.setFromSphericalCoords(distance, polar, azimuth).add(target)
}

export interface Flight {
  from: Shot
  to: Shot
  duration: number
  time: number
}

export function createFlight(from: Shot, to: Shot): Flight {
  const travel = from.target.distanceTo(to.target)
  return { from, to, duration: MathUtils.clamp(1.2 + travel / 300, 1.4, 3.6), time: 0 }
}

/** Moves the flight forward and returns the shot for this instant. */
export function advanceFlight(flight: Flight, dt: number): Shot {
  flight.time = Math.min(flight.time + dt, flight.duration)
  const { from, to } = flight
  const t = MathUtils.smootherstep(flight.time / flight.duration, 0, 1)
  const travel = from.target.distanceTo(to.target)
  // Long trips gain height halfway through.
  const climb = Math.sin(Math.PI * t) * Math.min(travel * 0.25, 200)
  const turn = MathUtils.euclideanModulo(to.azimuth - from.azimuth + Math.PI, Math.PI * 2) - Math.PI

  return {
    target: from.target.clone().lerp(to.target, t),
    distance: MathUtils.lerp(from.distance, to.distance, t) + climb,
    polar: MathUtils.lerp(from.polar, to.polar, t),
    azimuth: from.azimuth + turn * t,
  }
}
