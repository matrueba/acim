import { DirectionalLight, OrthographicCamera, Vector2, type Scene, type WebGLRenderer } from 'three'
import type { Point } from '../world/geometry.ts'
import { RADIUS } from './minimap.ts'

/** Pixels per metre. */
const RESOLUTION = 2
/** How much lighter than the village it is: at such a small size, it would look dull. */
const BRIGHTNESS = 1.6

/** The village from above, with north at the top. The area it covers is in metres. */
export interface Plan {
  image: HTMLCanvasElement
  x: number
  z: number
  width: number
  depth: number
}

/**
 * A picture of the village itself, so that the minimap is always up to date with
 * the models. It is drawn on the screen, piece by piece, and copied from there: the
 * next frame has to come right after, to cover it before anyone sees it.
 */
export function takePlan(gl: WebGLRenderer, scene: Scene, boundary: Point[]): Plan {
  const xs = boundary.map(([x]) => x)
  const zs = boundary.map(([, z]) => z)
  const x = Math.min(...xs) - RADIUS
  const z = Math.min(...zs) - RADIUS
  const width = Math.max(...xs) + RADIUS - x
  const depth = Math.max(...zs) + RADIUS - z

  const image = document.createElement('canvas')
  image.width = Math.ceil(width * RESOLUTION)
  image.height = Math.ceil(depth * RESOLUTION)
  const context = image.getContext('2d')

  const camera = new OrthographicCamera(x, x + width, -z, -z - depth, 1, 2000)
  camera.position.y = 1000
  camera.rotation.x = -Math.PI / 2

  // There are only shadows around the walker: better to have none.
  const sun = scene.getObjectByProperty('isDirectionalLight', true)
  const exposure = gl.toneMappingExposure
  if (sun instanceof DirectionalLight) sun.shadow.intensity = 0
  gl.toneMappingExposure = exposure * BRIGHTNESS

  const piece = gl.getDrawingBufferSize(new Vector2())
  for (let top = 0; top < image.height; top += piece.y) {
    for (let left = 0; left < image.width; left += piece.x) {
      camera.setViewOffset(image.width, image.height, left, top, piece.x, piece.y)
      gl.render(scene, camera)
      context?.drawImage(gl.domElement, left, top)
    }
  }

  if (sun instanceof DirectionalLight) sun.shadow.intensity = 1
  gl.toneMappingExposure = exposure
  return { image, x, z, width, depth }
}
