import { useLoader, useThree } from '@react-three/fiber'
import { useLayoutEffect } from 'react'
import { EquirectangularReflectionMapping, NeutralToneMapping } from 'three'
import { HDRLoader } from 'three/addons/loaders/HDRLoader.js'
import { useSceneData, worldUrl } from './data.ts'

/** Sky, ambient light and exposure, as set in escena.json. */
export function Environment() {
  const { environment, exposure } = useSceneData()
  const sky = useLoader(HDRLoader, worldUrl(environment.file))
  const gl = useThree((state) => state.gl)
  const scene = useThree((state) => state.scene)

  useLayoutEffect(() => {
    sky.mapping = EquirectangularReflectionMapping
    scene.background = sky
    scene.environment = sky
    scene.environmentIntensity = environment.intensity
    gl.toneMapping = NeutralToneMapping
    gl.toneMappingExposure = exposure
  }, [environment, exposure, gl, scene, sky])

  return null
}
