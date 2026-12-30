import { useFrame } from '@react-three/fiber'
import { useMemo, useRef } from 'react'
import { Vector3 } from 'three'
import { useStore } from '../store.ts'
import { usePlaces, type Vec3 } from '../world/data.ts'
import { markers } from './markers.ts'
import { signposts } from './signposts.ts'

interface Label {
  id: string
  element: HTMLElement
  x: number
  y: number
  /** When two overlap, the one with the lowest number stays. */
  rank: number
}

interface Box {
  x0: number
  x1: number
  y0: number
  y1: number
}

const GAP = 4
/** Height of the post between the label and its place (1.5rem in explore.css). */
const POST = 27
/** What lies on top of the map: a label under it could not be read. */
const PANELS = '.back, .places summary, .places[open] ul, .place-card, .legend, .credits'

/** Takes each marker to its point on the screen and folds the ones that do not fit. */
export function MarkerLayout({ placeId }: { placeId: string | null }) {
  const places = usePlaces()
  const points = useMemo<{ id: string; at: Vec3; towards?: Vec3 }[]>(
    () => [...signposts, ...places.map(({ id, marker }) => ({ id, at: marker }))],
    [places],
  )
  const point = useRef(new Vector3())
  const direction = useRef(new Vector3())
  const frame = useRef(0)
  const count = useRef(0)

  useFrame(({ camera, size }) => {
    const labels: Label[] = []

    for (const { id, at, towards } of points) {
      const element = markers.get(id)
      if (!element) continue
      const p = point.current.set(...at).applyMatrix4(camera.matrixWorldInverse)
      const depth = -p.z
      if (towards) {
        // The arrow follows the road as seen from here, so it turns with the map.
        const v = direction.current.set(...towards).sub(FOOT.set(...at)).transformDirection(camera.matrixWorldInverse)
        const bearing = Math.atan2(-(v.y * depth + p.y * v.z), v.x * depth + p.x * v.z)
        element.style.setProperty('--bearing', `${bearing.toFixed(2)}rad`)
      }
      p.applyMatrix4(camera.projectionMatrix)
      const visible = depth > 0 && Math.abs(p.x) < 1.05 && Math.abs(p.y) < 1.05
      element.style.visibility = visible ? 'visible' : 'hidden'
      if (!visible) continue

      const x = ((p.x + 1) / 2) * size.width
      const y = ((1 - p.y) / 2) * size.height
      element.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0)`
      labels.push({ id, element, x, y, rank: towards ? 0 : depth })
    }

    // There is no need to measure on every frame, unless what is in view changes.
    const changed = labels.length !== count.current
    count.current = labels.length
    if (changed || frame.current++ % 8 === 0) fold(labels, size.width, placeId, useStore.getState().hovered)
  })

  return null
}

const FOOT = new Vector3()

function fold(labels: Label[], width: number, placeId: string | null, hovered: string | null) {
  const rankOf = ({ id, rank }: Label) => (id === hovered ? -2 : id === placeId ? -1 : rank)
  const taken: Box[] = [...document.querySelectorAll(PANELS)].map((panel) => {
    const { left, right, top, bottom } = panel.getBoundingClientRect()
    return { x0: left, x1: right, y0: top, y1: bottom }
  })

  labels
    .sort((a, b) => rankOf(a) - rankOf(b))
    .forEach(({ element, x, y }, order) => {
      const text = element.querySelector('span')
      if (!text) return
      const half = text.offsetWidth / 2 + GAP
      const foot = y - POST
      const box = { x0: x - half, x1: x + half, y0: foot - text.offsetHeight - GAP, y1: foot + GAP }
      const offScreen = box.x0 < 0 || box.x1 > width || box.y0 < 0
      const folded =
        offScreen || taken.some((o) => box.x0 < o.x1 && box.x1 > o.x0 && box.y0 < o.y1 && box.y1 > o.y0)
      element.toggleAttribute('data-folded', folded)
      element.style.zIndex = String(labels.length - order)
      if (!folded) taken.push(box)
    })
}
