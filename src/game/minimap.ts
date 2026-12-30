import type { Place } from '../world/data.ts'
import type { Point } from '../world/geometry.ts'
import type { Plan } from './plan.ts'

/** Metres from the walker to the edge. */
export const RADIUS = 65

/** As in styles.css. */
const NIGHT = '#17122f'
const VIOLET = '#6942e4'
const LIGHT = '#f3f0fc'

/** The canvas is in Game.tsx, and MinimapPainter draws on it from inside the scene. */
export const minimap: { canvas: HTMLCanvasElement | null } = { canvas: null }

/** The walker is always in the middle and looks up; the village turns around. */
export function paintMinimap(canvas: HTMLCanvasElement, plan: Plan, places: Place[], [x, z]: Point, heading: number) {
  const context = canvas.getContext('2d')
  if (!context) return
  const size = Math.round(canvas.clientWidth * devicePixelRatio)
  if (canvas.width !== size) canvas.width = canvas.height = size
  const middle = size / 2
  const metre = middle / RADIUS

  context.setTransform(metre, 0, 0, metre, middle, middle)
  context.rotate(heading)
  context.translate(-x, -z)
  context.drawImage(plan.image, plan.x, plan.z, plan.width, plan.depth)

  context.fillStyle = VIOLET
  context.strokeStyle = LIGHT
  context.lineWidth = 1.3
  for (const { marker } of places) {
    context.beginPath()
    context.arc(marker[0], marker[2], 3.2, 0, Math.PI * 2)
    context.fill()
    context.stroke()
  }

  // From here on, in pixels of the page.
  context.setTransform(devicePixelRatio, 0, 0, devicePixelRatio, middle, middle)
  const rim = canvas.clientWidth / 2 - 13

  context.fillStyle = NIGHT
  context.beginPath()
  context.arc(Math.sin(heading) * rim, -Math.cos(heading) * rim, 9, 0, Math.PI * 2)
  context.fill()
  context.fillStyle = LIGHT
  context.font = '700 13px "Alegreya Sans", sans-serif'
  context.textAlign = 'center'
  context.textBaseline = 'middle'
  context.fillText('N', Math.sin(heading) * rim, 1 - Math.cos(heading) * rim)

  context.strokeStyle = NIGHT
  context.lineWidth = 2
  context.lineJoin = 'round'
  context.beginPath()
  context.moveTo(0, -10)
  context.lineTo(7, 7)
  context.lineTo(0, 3)
  context.lineTo(-7, 7)
  context.closePath()
  context.stroke()
  context.fill()
}
