import { Group } from 'three'
import type { Point } from './geometry.ts'

/** A frame to build against a wall: x goes along it, from one end, and z points outwards. */
export function createWallFrame([ax, az]: Point, [bx, bz]: Point) {
  const frame = new Group()
  frame.position.set(ax, 0, az)
  frame.rotation.y = -Math.atan2(bz - az, bx - ax)
  return { frame, length: Math.hypot(bx - ax, bz - az) }
}
