/** A point on the map, in metres: x goes east and z goes south. */
export type Point = [x: number, z: number]

export function isInside([x, z]: Point, outline: Point[]) {
  let inside = false
  outline.forEach(([ax, az], i) => {
    const [bx, bz] = outline[(i + 1) % outline.length]
    if (az > z !== bz > z && x < ((bx - ax) * (z - az)) / (bz - az) + ax) inside = !inside
  })
  return inside
}

/** The point closest to another one on the line that joins all these corners. */
export function nearestOnLine([x, z]: Point, line: Point[]): Point {
  let nearest = line[0]
  let best = Infinity

  for (let i = 1; i < line.length; i++) {
    const [ax, az] = line[i - 1]
    const [bx, bz] = line[i]
    const length2 = (bx - ax) ** 2 + (bz - az) ** 2
    const t = length2 ? Math.min(Math.max(((x - ax) * (bx - ax) + (z - az) * (bz - az)) / length2, 0), 1) : 0
    const [cx, cz] = [ax + t * (bx - ax), az + t * (bz - az)]
    const distance2 = (x - cx) ** 2 + (z - cz) ** 2
    if (distance2 < best) {
      best = distance2
      nearest = [cx, cz]
    }
  }
  return nearest
}
