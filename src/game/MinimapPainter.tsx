import { useFrame } from '@react-three/fiber'
import { useRef } from 'react'
import type { Scene } from 'three'
import { usePlaces, useSceneData } from '../world/data.ts'
import { minimap, paintMinimap } from './minimap.ts'
import { takePlan, type Plan } from './plan.ts'

/** The scene is always the same one, so the picture is only taken on the first visit. */
const plans = new WeakMap<Scene, Plan>()

/** Keeps the minimap up to date with where the walker is and where they are looking. */
export function MinimapPainter() {
  const { boundary } = useSceneData()
  const places = usePlaces()
  const last = useRef<{ canvas: HTMLCanvasElement; x: number; z: number; heading: number }>(null)

  useFrame(({ camera, gl, scene, size }) => {
    const { canvas } = minimap
    // With the window folded there is nothing to take the picture with.
    if (!canvas || size.width < 1 || size.height < 1) return
    const { x, z } = camera.position
    const heading = camera.rotation.y
    const previous = last.current
    // Nobody would notice less than 5 cm or a tenth of a degree.
    const same =
      previous?.canvas === canvas &&
      Math.hypot(x - previous.x, z - previous.z) < 0.05 &&
      Math.abs(heading - previous.heading) < 0.002
    if (same) return
    last.current = { canvas, x, z, heading }

    let plan = plans.get(scene)
    if (!plan) {
      plan = takePlan(gl, scene, boundary)
      plans.set(scene, plan)
    }
    paintMinimap(canvas, plan, places, [x, z], heading)
  })

  return null
}
