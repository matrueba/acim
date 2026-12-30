import { useThree } from '@react-three/fiber'
import { useEffect, useRef, type ReactNode } from 'react'
import { Mesh, Texture, type Group, type Object3D } from 'three'
import { useStore } from '../store.ts'

/**
 * Uploads textures and geometry and compiles the materials behind the loading
 * screen. Otherwise the view freezes the first time each area comes up.
 */
export function Warmup({ children }: { children: ReactNode }) {
  const ready = useStore((state) => state.ready)
  const gl = useThree((state) => state.gl)
  const scene = useThree((state) => state.scene)
  const camera = useThree((state) => state.camera)
  const world = useRef<Group>(null)

  useEffect(() => {
    let current = true

    const warmUp = async () => {
      const textures = new Set<Texture>()
      world.current?.traverse((object) => {
        if (!(object instanceof Mesh)) return
        for (const value of Object.values(object.material)) if (value instanceof Texture) textures.add(value)
      })
      // One at a time, so that the progress bar does not freeze.
      for (const texture of textures) {
        gl.initTexture(texture)
        await new Promise(requestAnimationFrame)
        if (!current) return
      }
      await gl.compileAsync(scene, camera)
      if (!current || !world.current) return

      // A frame with nothing culled forces all the geometry to be uploaded too.
      const cullable: Object3D[] = []
      world.current.traverse((object) => {
        if (object.frustumCulled) cullable.push(object)
      })
      for (const object of cullable) object.frustumCulled = false
      world.current.visible = true
      gl.shadowMap.needsUpdate = true
      gl.render(scene, camera)
      for (const object of cullable) object.frustumCulled = true

      useStore.setState({ ready: true })
    }

    void warmUp()
    return () => {
      current = false
    }
  }, [camera, gl, scene])

  return (
    <group ref={world} visible={ready}>
      {children}
    </group>
  )
}
