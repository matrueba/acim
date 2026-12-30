import { Mesh, Vector3, type Object3D } from 'three'

const STEP = 2

/**
 * Terrain height at any point without casting rays: a 2 m grid is filled in with
 * the triangles of the terrain in colisiones.glb.
 */
export class Heightmap {
  private readonly x0: number
  private readonly z0: number
  private readonly columns: number
  private readonly rows: number
  private readonly cells: Float32Array

  constructor(collisions: Object3D) {
    const terrain = collisions.getObjectByName('Colision_terreno')
    if (!(terrain instanceof Mesh)) throw new Error('Colision_terreno is missing from colisiones.glb')

    terrain.updateWorldMatrix(true, false)
    const { index, attributes } = terrain.geometry
    const points = Array.from({ length: attributes.position.count }, (_, i) =>
      new Vector3().fromBufferAttribute(attributes.position, i).applyMatrix4(terrain.matrixWorld),
    )

    let [x0, z0, x1, z1] = [Infinity, Infinity, -Infinity, -Infinity]
    for (const { x, z } of points) {
      x0 = Math.min(x0, x)
      z0 = Math.min(z0, z)
      x1 = Math.max(x1, x)
      z1 = Math.max(z1, z)
    }
    this.x0 = x0
    this.z0 = z0
    this.columns = Math.ceil((x1 - x0) / STEP) + 1
    this.rows = Math.ceil((z1 - z0) / STEP) + 1
    this.cells = new Float32Array(this.columns * this.rows)

    for (let i = 0; i < index.count; i += 3) {
      this.fill(points[index.getX(i)], points[index.getX(i + 1)], points[index.getX(i + 2)])
    }
  }

  at(x: number, z: number) {
    const u = clamp((x - this.x0) / STEP, 0, this.columns - 1.001)
    const v = clamp((z - this.z0) / STEP, 0, this.rows - 1.001)
    const i = Math.floor(u)
    const j = Math.floor(v)
    const top = mix(this.cell(i, j), this.cell(i + 1, j), u - i)
    const bottom = mix(this.cell(i, j + 1), this.cell(i + 1, j + 1), u - i)
    return mix(top, bottom, v - j)
  }

  private cell(i: number, j: number) {
    return this.cells[j * this.columns + i]
  }

  private fill(a: Vector3, b: Vector3, c: Vector3) {
    const area = (b.x - a.x) * (c.z - a.z) - (c.x - a.x) * (b.z - a.z)
    if (area === 0) return
    const i0 = Math.ceil((Math.min(a.x, b.x, c.x) - this.x0) / STEP)
    const i1 = Math.floor((Math.max(a.x, b.x, c.x) - this.x0) / STEP)
    const j0 = Math.ceil((Math.min(a.z, b.z, c.z) - this.z0) / STEP)
    const j1 = Math.floor((Math.max(a.z, b.z, c.z) - this.z0) / STEP)

    for (let j = j0; j <= j1; j++) {
      for (let i = i0; i <= i1; i++) {
        const x = this.x0 + i * STEP
        const z = this.z0 + j * STEP
        const wb = ((x - a.x) * (c.z - a.z) - (c.x - a.x) * (z - a.z)) / area
        const wc = ((b.x - a.x) * (z - a.z) - (x - a.x) * (b.z - a.z)) / area
        if (wb < 0 || wc < 0 || wb + wc > 1) continue
        this.cells[j * this.columns + i] = a.y + wb * (b.y - a.y) + wc * (c.y - a.y)
      }
    }
  }
}

const mix = (a: number, b: number, t: number) => a + (b - a) * t
const clamp = (n: number, min: number, max: number) => Math.min(Math.max(n, min), max)
