import { useFrame, useThree } from '@react-three/fiber'
import { useEffect, useMemo, useRef, type RefObject } from 'react'
import { Vector3, type DirectionalLight } from 'three'
import { useStore } from '../store.ts'
import { useSceneData } from './data.ts'
import type { Focus } from './focus.ts'

const RESOLUTION = 4096
const DISTANCE = 700

/**
 * Sun with shadows around whatever is being looked at. Nothing moves in the
 * village, so the shadow map is only redrawn when the gaze shifts.
 */
export function Sun({ focus }: { focus: RefObject<Focus> }) {
  const { sun } = useSceneData()
  const ready = useStore((state) => state.ready)
  const gl = useThree((state) => state.gl)
  const light = useRef<DirectionalLight>(null)
  const last = useRef({ center: new Vector3(), radius: 0 })

  const axes = useMemo(() => {
    const toSun = new Vector3(...sun.direction).normalize()
    const right = new Vector3(0, 1, 0).cross(toSun).normalize()
    return { toSun, right, up: toSun.clone().cross(right) }
  }, [sun])

  useEffect(() => {
    gl.shadowMap.autoUpdate = false
    gl.shadowMap.needsUpdate = true
  }, [gl, ready])

  useFrame(() => {
    if (!light.current) return
    const { center, radius } = focus.current
    const previous = last.current
    const radiusChanged = Math.abs(radius - previous.radius) > previous.radius * 0.25
    if (!radiusChanged && center.distanceTo(previous.center) < previous.radius * 0.2) return

    previous.center.copy(center)
    previous.radius = radius

    // It moves by whole pixels of the map; otherwise the edges shimmer when walking.
    const { toSun, right, up } = axes
    const pixel = (radius * 2) / RESOLUTION
    const { target, position, shadow } = light.current
    target.position
      .copy(toSun)
      .multiplyScalar(center.dot(toSun))
      .addScaledVector(right, Math.round(center.dot(right) / pixel) * pixel)
      .addScaledVector(up, Math.round(center.dot(up) / pixel) * pixel)
    position.copy(target.position).addScaledVector(toSun, DISTANCE)
    target.updateMatrixWorld()

    shadow.camera.left = shadow.camera.bottom = -radius
    shadow.camera.right = shadow.camera.top = radius
    shadow.camera.updateProjectionMatrix()
    gl.shadowMap.needsUpdate = true
  })

  return (
    <directionalLight
      ref={light}
      castShadow
      color={sun.color}
      intensity={sun.intensity}
      shadow-mapSize={[RESOLUTION, RESOLUTION]}
      shadow-camera-near={1}
      shadow-camera-far={DISTANCE * 2}
      shadow-bias={-0.0003}
      shadow-normalBias={0.05}
    />
  )
}
