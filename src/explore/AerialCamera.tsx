import { useFrame, useThree } from '@react-three/fiber'
import { useEffect, useLayoutEffect, useMemo, useRef, type RefObject } from 'react'
import { MathUtils, PerspectiveCamera, Vector3 } from 'three'
import { MapControls } from 'three/addons/controls/MapControls.js'
import { useStore } from '../store.ts'
import { usePlaces, useSceneData } from '../world/data.ts'
import type { Focus } from '../world/focus.ts'
import { listenToKeyboard, readMovement } from '../world/keyboard.ts'
import { useHeightmap } from '../world/models.ts'
import { clampToBoundary } from './boundary.ts'
import { advanceFlight, applyShot, createFlight, openingShot, shotFrom, type Flight, type Shot } from './shot.ts'
import { storyOf } from './stories.ts'

/** Metres the camera always keeps above the terrain. */
const MIN_CLEARANCE = 6
/** With the keyboard, how much of the viewing distance is covered per second. */
const MOVE_SPEED = 0.7
/** Radians per second when turning with Q and E. */
const TURN_SPEED = 1.2
/** Radians the view tilts when dragging from one edge of the screen to the other. */
const TILT = Math.PI
/** Bit of the middle button in `PointerEvent.buttons`. */
const MIDDLE_BUTTON = 4

/** The view a place was zoomed in from. */
interface Origin {
  placeId: string
  shot: Shot
}

/**
 * What was on screen when leaving through "Verlo a pie", so that it is all the
 * same on the way back. Coming in any other way starts from the beginning.
 */
let memory: { placeId: string; shot: Shot; origin: Origin | null } | null = null

/** Map-like aerial view: drag, turn, zoom and fly to each place. */
export function AerialCamera({ placeId, focus }: { placeId: string | null; focus: RefObject<Focus> }) {
  const scene = useSceneData()
  const places = usePlaces()
  const heightmap = useHeightmap()
  const ready = useStore((state) => state.ready)
  const camera = useThree((state) => state.camera)
  const canvas = useThree((state) => state.gl.domElement)

  const flight = useRef<Flight>(null)
  /** Where leaving the current place goes back to. */
  const origin = useRef<Origin>(null)
  const drive = useRef({ right: 0, forward: 0, turn: 0 })
  /** Terrain height under the point being looked at. */
  const ground = useRef(0)
  const before = useRef(new Vector3())

  const map = useMemo(() => {
    const { pitch, distance } = scene.flight
    const controls = new MapControls(camera)
    controls.enableDamping = true
    controls.dampingFactor = 0.08
    controls.zoomToCursor = true
    controls.zoomSpeed = 2
    // It tilts the view, and MapControls does not know how to do only that.
    controls.mouseButtons.MIDDLE = null
    controls.minDistance = distance[0]
    controls.maxDistance = distance[1]
    // The controls measure the angle from the vertical; escena.json, from the horizon.
    controls.minPolarAngle = MathUtils.degToRad(90 - pitch[1])
    controls.maxPolarAngle = MathUtils.degToRad(90 - pitch[0])
    return controls
  }, [camera, scene])

  /** The visitor takes over: the flight ends and there is nowhere to return to. */
  const takeOver = () => {
    flight.current = null
    origin.current = null
    useStore.setState({ moved: true, arrivedAt: null })
  }

  const tilt = ({ buttons, movementY }: PointerEvent) => {
    if (!(buttons & MIDDLE_BUTTON) || movementY === 0) return
    takeOver()
    map.rotateUp((movementY / canvas.clientHeight) * TILT)
  }

  useEffect(() => {
    map.connect(canvas)
    map.addEventListener('start', takeOver)
    canvas.addEventListener('pointermove', tilt)
    return () => {
      canvas.removeEventListener('pointermove', tilt)
      map.removeEventListener('start', takeOver)
      map.disconnect()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [canvas, map])

  useEffect(() => listenToKeyboard(), [])

  const show = (shot: Shot) => {
    map.target.copy(shot.target)
    applyShot(shot, camera.position)
    ground.current = heightmap.at(shot.target.x, shot.target.z)
    map.update()
  }

  /** Moving and turning with the keyboard: the further the view, the faster. */
  const steer = (dt: number) => {
    // With a story open, the arrow keys are for reading it.
    const { right, forward, turn } = storyOf(placeId) ? STILL : readMovement()
    if (right || forward || turn) takeOver()

    const d = drive.current
    d.right = MathUtils.damp(d.right, right, 9, dt)
    d.forward = MathUtils.damp(d.forward, forward, 9, dt)
    d.turn = MathUtils.damp(d.turn, turn, 9, dt)
    if (Math.abs(d.right) + Math.abs(d.forward) + Math.abs(d.turn) < 0.002) return

    const { target } = map
    const arm = camera.position.sub(target).applyAxisAngle(UP, d.turn * TURN_SPEED * dt)
    const length = Math.hypot(arm.x, arm.z)
    const [backX, backZ] = [arm.x / length, arm.z / length]
    const step = arm.length() * MOVE_SPEED * dt
    target.x += (backZ * d.right - backX * d.forward) * step
    target.z += (-backX * d.right - backZ * d.forward) * step
    camera.position.add(target)
  }

  /** Stay on the map, follow the terrain and never go underground. */
  const constrain = () => {
    const { target } = map
    before.current.copy(target)
    clampToBoundary(target, scene.boundary)
    const height = heightmap.at(target.x, target.z)
    target.y += height - ground.current
    ground.current = height
    camera.position.add(target).sub(before.current)

    const lowest = heightmap.at(camera.position.x, camera.position.z) + MIN_CLEARANCE
    camera.position.y = Math.max(camera.position.y, lowest)
  }

  useLayoutEffect(() => {
    if (camera instanceof PerspectiveCamera) {
      camera.fov = 50
      camera.near = 1
      camera.updateProjectionMatrix()
    }
    const previous = memory?.placeId === placeId ? memory : null
    memory = null
    origin.current = previous?.origin ?? null
    show(previous?.shot ?? openingShot(places, scene))
    return () => useStore.setState({ arrivedAt: null })
    // Only on entering the section; from then on the visitor is in charge.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // In the layout phase: the camera is shared, and walking moves it straight away.
  useLayoutEffect(
    () => () => {
      memory = placeId
        ? { placeId, shot: shotFrom(camera.position, map.target), origin: origin.current }
        : null
    },
    [camera, map, placeId],
  )

  const flyTo = (to: Shot) => {
    const from = shotFrom(camera.position, map.target)
    const alreadyThere = from.target.distanceTo(to.target) + Math.abs(from.distance - to.distance) < 1
    if (alreadyThere || matchMedia('(prefers-reduced-motion: reduce)').matches) {
      show(to)
      flight.current = null
      useStore.setState({ arrivedAt: placeId, hovered: null })
    } else {
      flight.current = createFlight(from, to)
      useStore.setState({ arrivedAt: null, hovered: null })
    }
  }

  const place = places.find(({ id }) => id === placeId)

  useEffect(() => {
    if (!ready) return
    if (place) {
      if (origin.current?.placeId !== place.id) {
        // Halfway through a flight, what counts is where it was heading.
        const shot = flight.current?.to ?? shotFrom(camera.position, map.target)
        origin.current = { placeId: place.id, shot }
      }
      flyTo(shotFrom(place.flight.camera, place.flight.target))
    } else if (origin.current) {
      flyTo(origin.current.shot)
      origin.current = null
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready, place])

  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.1)
    steer(dt)
    if (flight.current) {
      show(advanceFlight(flight.current, dt))
      if (flight.current.time >= flight.current.duration) {
        flight.current = null
        useStore.setState({ arrivedAt: placeId })
      }
    } else {
      map.update()
      constrain()
    }

    focus.current.center.copy(map.target)
    focus.current.radius = MathUtils.clamp(camera.position.distanceTo(map.target) * 1.1, 90, 360)
  })

  return null
}

const UP = new Vector3(0, 1, 0)
const STILL = { right: 0, forward: 0, turn: 0 }
