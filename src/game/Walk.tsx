import { useFrame, useThree } from '@react-three/fiber'
import { CapsuleCollider, Physics, TrimeshCollider, useRapier, type RapierCollider } from '@react-three/rapier'
import { useEffect, useLayoutEffect, useMemo, useRef, type RefObject } from 'react'
import { MathUtils, PerspectiveCamera } from 'three'
import { useStore } from '../store.ts'
import { usePlaces, useSceneData } from '../world/data.ts'
import type { Focus } from '../world/focus.ts'
import { listenToKeyboard, readMovement } from '../world/keyboard.ts'
import { useModels } from '../world/models.ts'
import { useScenery } from '../world/vegetation.ts'
import { MinimapPainter } from './MinimapPainter.tsx'
import { createSolid } from './solid.ts'
import { Walker } from './walker.ts'

/** Metres per second. The convent is a kilometre and a half from the square. */
const WALK_SPEED = 3.2
const RUN_SPEED = 7.5
const SENSITIVITY = 0.0022
const MAX_PITCH = 1.5
/** There is no village below this: whoever gets here has slipped through. */
const OUT_OF_THE_WORLD = -40

interface Props {
  /** Place to start from; if there is none, the one in escena.json. */
  placeId: string | null
  focus: RefObject<Focus>
}

export default function Walk(props: Props) {
  const { walk } = useSceneData()
  const scenery = useScenery()
  const { collisions, props: models } = useModels()
  const solid = useMemo(() => createSolid(collisions, models, scenery), [collisions, models, scenery])
  const capsule = useRef<RapierCollider>(null)

  return (
    <Physics>
      <TrimeshCollider args={solid} />
      <CapsuleCollider ref={capsule} args={[walk.height / 2 - walk.radius, walk.radius]} />
      <Player {...props} capsule={capsule} />
      <MinimapPainter />
    </Physics>
  )
}

function Player({ placeId, focus, capsule }: Props & { capsule: RefObject<RapierCollider | null> }) {
  const { walk } = useSceneData()
  const places = usePlaces()
  const respawns = useStore((state) => state.respawns)
  const camera = useThree((state) => state.camera)
  const { world } = useRapier()

  const walker = useRef<Walker>(null)
  const heading = useRef(0)
  const pitch = useRef(0)
  const velocity = useRef({ x: 0, z: 0 })
  const eyes = useRef(0)

  const { onFoot: start } =
    places.find(({ id }) => id === placeId) ?? places.find(({ id }) => id === walk.start) ?? places[0]

  useEffect(() => {
    if (!capsule.current) return
    // Rapier does not see what has just been created until the next step.
    world.step()
    const created = new Walker(world, capsule.current, walk)
    walker.current = created
    useStore.setState({ walkReady: true })
    return () => {
      walker.current = null
      created.dispose()
      useStore.setState({ walkReady: false })
    }
  }, [capsule, walk, world])

  const respawn = () => {
    const [x, y, z] = start.position
    walker.current?.place(x, y, z)
    heading.current = start.heading
    pitch.current = 0
    velocity.current = { x: 0, z: 0 }
    eyes.current = y
  }

  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(respawn, [respawns, start, world])

  useLayoutEffect(() => {
    if (!(camera instanceof PerspectiveCamera)) return
    camera.fov = 65
    camera.near = 0.1
    camera.updateProjectionMatrix()
  }, [camera])

  useEffect(() => listenToKeyboard(), [])

  useEffect(() => {
    const look = ({ movementX, movementY }: MouseEvent) => {
      if (!useStore.getState().playing) return
      heading.current -= movementX * SENSITIVITY
      pitch.current = MathUtils.clamp(pitch.current - movementY * SENSITIVITY, -MAX_PITCH, MAX_PITCH)
    }
    document.addEventListener('mousemove', look)
    return () => document.removeEventListener('mousemove', look)
  }, [])

  useFrame((_, delta) => {
    if (!walker.current) return
    // If the browser stalls for a moment, better to go slowly than through a wall.
    const dt = Math.min(delta, 0.05)

    const { right, forward, running } = useStore.getState().playing ? readMovement() : STILL
    const speed = running ? RUN_SPEED : WALK_SPEED
    const [sin, cos] = [Math.sin(heading.current), Math.cos(heading.current)]
    const v = velocity.current
    v.x = MathUtils.damp(v.x, (right * cos - forward * sin) * speed, 12, dt)
    v.z = MathUtils.damp(v.z, (-right * sin - forward * cos) * speed, 12, dt)
    walker.current.walk(v.x * dt, v.z * dt, dt)
    if (walker.current.feet.y < OUT_OF_THE_WORLD) respawn()

    // The eyes smooth out the steps, without lagging behind in a fall.
    const { x, y, z } = walker.current.feet
    eyes.current = MathUtils.clamp(MathUtils.damp(eyes.current, y, 18, dt), y - 0.4, y + 0.4)
    camera.position.set(x, eyes.current + walk.eyeHeight, z)
    camera.rotation.set(pitch.current, heading.current, 0, 'YXZ')

    focus.current.center.set(x, y, z)
    focus.current.radius = 90
  })

  return null
}

const STILL = { right: 0, forward: 0, running: false }
