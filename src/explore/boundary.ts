import type { Vector3 } from 'three'
import { isInside, nearestOnLine, type Point } from '../world/geometry.ts'

/** If the point is outside the boundary, moves it to the nearest edge. */
export function clampToBoundary(point: Vector3, boundary: Point[]) {
  const from: Point = [point.x, point.z]
  if (isInside(from, boundary)) return
  const [x, z] = nearestOnLine(from, [...boundary, boundary[0]])
  point.x = x
  point.z = z
}
