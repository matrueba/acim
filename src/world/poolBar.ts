import {
  BoxGeometry, CanvasTexture, CylinderGeometry, DoubleSide, Mesh, MeshStandardMaterial, PlaneGeometry, SphereGeometry,
  SRGBColorSpace, Vector3, type BufferGeometry, type Group, type Object3D,
} from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import type { Point } from './geometry.ts'
import { createWallFrame } from './wall.ts'

/*
 * The bar and the entrance of the pools, as they are in reality. The GLBs bring a
 * generic house (Bar_piscina): here it loses its front doors, windows and awning,
 * the annexe gets lower, and a new front goes over the old one.
 */

/** The two stretches of the front, from left to right as seen from the road. */
const MAIN: [Point, Point] = [[117.9, -291.2], [133, -304.4]]
const ANNEXE: [Point, Point] = [[133.2, -304.4], [141, -324.4]]
/** What can be seen of the annexe: the rest is inside the pavilion. */
const ANNEXE_LENGTH = 17.4
/** Where the old annexe starts, along the main front. */
const ANNEXE_START = 19.6

/** Heights in metres. The ground is at about 5.35 by the wall and rises towards the road. */
const FOOT = 4.5
const GROUND = 5.3
const PLINTH = 6.25
const EAVES = 8.4
const ANNEXE_EAVES = 7.95
const ANNEXE_SLOPE = 0.03

/** How far the new front stands out from the old one. */
const FACE = 0.1

/** The porch, along the main front. Its roof rests on the one of the house. */
const PORCH = { start: 3.95, end: 9.05, depth: 2.15, beam: 7.85, top: 8.4 }
const PILLARS = [4.3, 8.7]

/** The ramp goes up along the annexe to a landing in front of its door. */
const RAMP = { start: 0.5, landing: 4.8, end: 8.2, width: 1.4, height: 5.75 }

const WHITE = new MeshStandardMaterial({ color: '#f1efe8', roughness: 0.9 })
const RED = new MeshStandardMaterial({ color: '#9c3d2e', roughness: 0.9 })
const RED_SHEET = new MeshStandardMaterial({ color: '#b03a30', roughness: 0.6 })
const TILE = new MeshStandardMaterial({ roughness: 0.9 })
// The tone that the roof of the house has in the GLB, over the same photo of tiles.
TILE.color.setRGB(1, 0.43, 0.22)
/** How many times the photo of the tiles repeats in a metre. */
const TILES_PER_METRE = 0.21
const STEEL = new MeshStandardMaterial({ color: '#a9adb0', roughness: 0.45, metalness: 0.4 })
const IRON = new MeshStandardMaterial({ color: '#25282b', roughness: 0.6 })
const GLASS = new MeshStandardMaterial({ color: '#36444d', roughness: 0.2 })
const CONCRETE = new MeshStandardMaterial({ color: '#aaa59b', roughness: 0.95 })
const DISH = new MeshStandardMaterial({ color: '#dcdcd8', roughness: 0.6, side: DoubleSide })
const WOOD = new MeshStandardMaterial({ color: '#8a5a34', roughness: 0.85 })

/** Piles up pieces against a wall and joins them, one mesh per material. */
class Front {
  readonly frame: Group
  private readonly pieces = new Map<MeshStandardMaterial, BufferGeometry[]>()

  constructor([from, to]: [Point, Point]) {
    this.frame = createWallFrame(from, to).frame
  }

  add(material: MeshStandardMaterial, geometry: BufferGeometry) {
    const pieces = this.pieces.get(material)
    if (pieces) pieces.push(geometry)
    else this.pieces.set(material, [geometry])
  }

  /** A box between two corners. */
  box(material: MeshStandardMaterial, x0: number, x1: number, y0: number, y1: number, z0: number, z1: number) {
    const box = new BoxGeometry(x1 - x0, y1 - y0, z1 - z0)
    this.add(material, box.translate((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2))
  }

  /** The white wall with its red plinth. */
  wall(length: number, top: number) {
    this.box(WHITE, -0.04, length, FOOT, top, 0, FACE)
    this.box(RED, -0.05, length, FOOT, PLINTH, 0, FACE + 0.03)
  }

  /** A window with bars. `x` is its middle and `y` its sill. */
  window(x: number, y: number, width: number, height: number) {
    const left = x - width / 2
    this.box(STEEL, left - 0.06, left + width + 0.06, y - 0.06, y + height + 0.06, FACE, FACE + 0.04)
    this.box(GLASS, left, left + width, y, y + height, FACE, FACE + 0.05)
    this.box(STEEL, x - 0.03, x + 0.03, y, y + height, FACE, FACE + 0.06)
    const bars = Math.round(width / 0.13)
    for (let i = 0; i <= bars; i++) {
      const bar = left + (width * i) / bars
      this.box(IRON, bar - 0.01, bar + 0.01, y - 0.04, y + height + 0.04, FACE + 0.12, FACE + 0.14)
    }
    for (const rail of [y, y + height / 2, y + height]) {
      this.box(IRON, left - 0.04, left + width + 0.04, rail - 0.015, rail + 0.015, FACE + 0.04, FACE + 0.15)
    }
  }

  /** A door of ribbed sheet metal. `x` is its middle. */
  door(x: number, y: number, width: number, height: number) {
    const left = x - width / 2
    this.box(STEEL, left, left + width, y, y + height, FACE, FACE + 0.06)
    const ribs = Math.round(width / 0.14)
    for (let i = 0; i <= ribs; i++) {
      const rib = left + (width * i) / ribs
      this.box(STEEL, rib - 0.025, rib + 0.025, y, y + height, FACE + 0.06, FACE + 0.1)
    }
    this.box(IRON, left + width - 0.2, left + width - 0.16, y + 0.95, y + 1.15, FACE + 0.06, FACE + 0.14)
  }

  build() {
    for (const [material, pieces] of this.pieces) {
      const mesh = new Mesh(mergeGeometries(pieces), material)
      mesh.castShadow = mesh.receiveShadow = true
      this.frame.add(mesh)
    }
    return this.frame
  }
}

/** A flat piece with four corners (in order around it) and any slope. */
function slab(corners: Point[], heightAt: (x: number, z: number) => number, thickness: number) {
  const geometry = new BoxGeometry(1, 1, 1)
  const { position } = geometry.attributes
  for (let i = 0; i < position.count; i++) {
    const back = position.getZ(i) < 0
    const right = position.getX(i) > 0
    const [x, z] = corners[back ? (right ? 2 : 3) : right ? 1 : 0]
    position.setXYZ(i, x, heightAt(x, z) + (position.getY(i) > 0 ? thickness : 0), z)
  }
  geometry.computeVertexNormals()
  return geometry
}

const annexeCeiling = (z: number) => ANNEXE_EAVES - ANNEXE_SLOPE * z

function createMainFront() {
  const front = new Front(MAIN)
  front.wall(20.08, EAVES)

  // The ticket booth, at the left end.
  front.box(WHITE, 0, 1.15, FOOT, 7.2, 0, 0.9)
  front.box(RED, -0.03, 1.18, FOOT, PLINTH, 0, 0.93)
  front.box(GLASS, 0.2, 0.95, 6.45, 7.05, 0.9, 0.92)
  front.box(STEEL, 0.1, 1.05, 6.38, 6.45, 0.9, 1.08)
  front.add(RED_SHEET, slab([[-0.12, 1.15], [1.27, 1.15], [1.27, 0], [-0.12, 0]], (_, z) => 7.42 - 0.2 * z, 0.06))

  const { start, end, depth, beam, top } = PORCH
  for (const x of PILLARS) {
    front.box(WHITE, x - 0.21, x + 0.21, FOOT, beam, depth - 0.21, depth + 0.21)
    front.box(RED, x - 0.24, x + 0.24, FOOT, 6.65, depth - 0.24, depth + 0.24)
  }
  front.box(WHITE, start, end, beam, top, depth - 0.16, depth + 0.16)
  for (const x of [start, end - 0.3]) front.box(WHITE, x, x + 0.3, beam, top, 0, depth)
  const roof: Point[] = [[start - 0.3, 2.65], [end + 0.3, 2.65], [end + 0.3, -1.2], [start - 0.3, -1.2]]
  const tiles = slab(roof, (_, z) => top + 0.12 * (depth - z), 0.1)
  const { position, uv } = tiles.attributes
  for (let i = 0; i < uv.count; i++) uv.setXY(i, position.getX(i) * TILES_PER_METRE, position.getZ(i) * TILES_PER_METRE)
  front.add(TILE, tiles)

  front.window(3.1, 6.6, 1.1, 1)
  front.door(5.7, GROUND, 1.7, 2.15)
  front.window(10.7, 6.6, 1.2, 1.05)
  front.window(13.5, 6.6, 1.2, 1.05)
  front.door(16.95, GROUND, 1.15, 2.2)

  // Lights under the eaves, over the sign.
  for (const x of [18.1, 19.1]) front.box(IRON, x - 0.07, x + 0.07, 8.17, 8.29, FACE, FACE + 0.22)

  // The litter bin.
  front.add(WOOD, new CylinderGeometry(0.2, 0.17, 0.62, 12).translate(18, 5.95, 0.5))
  front.add(IRON, new CylinderGeometry(0.05, 0.23, 0.2, 12).translate(18, 6.42, 0.5))
  front.box(IRON, 17.97, 18.03, FOOT, 6.4, 0.24, 0.3)

  // The aerial and the dish, at the end of the ridge.
  front.box(STEEL, 19.88, 19.92, 10.1, 12, -5.62, -5.58)
  const dish = new SphereGeometry(0.7, 20, 6, 0, Math.PI * 2, 0, 0.62)
  front.add(DISH, dish.translate(0, -0.7, 0).rotateX(-1.1).translate(19.9, 10.95, -5.35))
  return front
}

function createAnnexeFront() {
  const front = new Front(ANNEXE)
  front.wall(ANNEXE_LENGTH, ANNEXE_EAVES)
  for (const x of [2.1, 4.8, 10.6, 13.6]) front.window(x, 6.6, 1.9, 1)
  front.door(7.2, RAMP.height, 1.1, 1.95)

  const { start, landing, end, width, height } = RAMP
  const floorAt = (x: number) => GROUND + (height - GROUND) * Math.min((x - start) / (landing - start), 1)
  const stretches = [[start, landing], [landing, end]]
  const rail = width + 0.08
  for (const [from, to] of stretches) {
    const strip = (z0: number, z1: number): Point[] => [[from, z1], [to, z1], [to, z0], [from, z0]]
    front.add(CONCRETE, slab(strip(0, width), (x) => floorAt(x) - 0.8, 0.8))
    front.add(RED, slab(strip(width, width + 0.16), (x) => floorAt(x) - 0.8, 1.05))
    for (const y of [0.35, 0.95]) {
      front.add(IRON, slab(strip(rail - 0.025, rail + 0.025), (x) => floorAt(x) + y, 0.05))
    }
  }
  const bars = Math.round((end - start) / 0.14)
  for (let i = 0; i <= bars; i++) {
    const x = start + 0.02 + ((end - start - 0.04) * i) / bars
    const half = i === 0 || i === bars ? 0.03 : 0.01
    front.box(IRON, x - half, x + half, floorAt(x) + 0.2, floorAt(x) + 0.97, rail - half, rail + half)
  }
  return front
}

/** The roof of the annexe goes in metres of the village, like the walls it covers. */
function createAnnexeRoof(front: Front) {
  const corners = ([[133.57, -304.25], [141.3, -324.4], [139, -327.5], [125.5, -312.95]] as Point[]).map(
    ([x, z]): Point => {
      const local = toFrame(front.frame, new Vector3(x, 0, z))
      return [local.x, local.z]
    },
  )
  front.add(RED_SHEET, slab(corners, (_, z) => annexeCeiling(z), 0.12))
}

function createSign(width: number, height: number, draw: (context: CanvasRenderingContext2D) => void) {
  const canvas = document.createElement('canvas')
  canvas.width = 1024
  canvas.height = Math.round((1024 * height) / width)
  const context = canvas.getContext('2d')
  if (context) draw(context)
  const map = new CanvasTexture(canvas)
  map.colorSpace = SRGBColorSpace
  map.anisotropy = 8
  const sign = new Mesh(new PlaneGeometry(width, height), new MeshStandardMaterial({ map, roughness: 0.7 }))
  sign.receiveShadow = true
  return sign
}

function createPoolsSign() {
  const sign = createSign(4.4, 0.42, (context) => {
    const { width, height } = context.canvas
    context.fillStyle = '#f1efe8'
    context.fillRect(0, 0, width, height)
    context.fillStyle = '#23303a'
    context.font = 'bold 76px Arial, sans-serif'
    context.textAlign = 'center'
    context.textBaseline = 'middle'
    context.fillText('PISCINA MUNICIPAL', width / 2, height / 2 + 4, width - 40)
  })
  sign.position.set((PORCH.start + PORCH.end) / 2, (PORCH.beam + PORCH.top) / 2, PORCH.depth + 0.165)
  return sign
}

function createBarSign() {
  const sign = createSign(1.7, 1, (context) => {
    const { width, height } = context.canvas
    const sky = context.createLinearGradient(0, 0, 0, height)
    sky.addColorStop(0, '#5db4e0')
    sky.addColorStop(0.62, '#a9dcee')
    sky.addColorStop(0.63, '#1f86b5')
    sky.addColorStop(0.82, '#46b3c9')
    sky.addColorStop(0.83, '#e8d3a0')
    context.fillStyle = sky
    context.fillRect(0, 0, width, height)

    // A parasol on the beach.
    context.fillStyle = '#6b4a2c'
    context.fillRect(836, 360, 10, 190)
    context.fillStyle = '#d8402f'
    context.beginPath()
    context.arc(841, 400, 120, Math.PI, 0)
    context.fill()
    context.fillStyle = '#f6f1e4'
    context.beginPath()
    context.ellipse(841, 400, 42, 120, 0, Math.PI, 0)
    context.fill()

    context.textBaseline = 'middle'
    context.fillStyle = '#17242c'
    context.font = 'bold 100px Arial, sans-serif'
    context.textAlign = 'center'
    context.fillText('BAR-RESTAURANTE', width / 2, 100, width - 60)
    context.fillStyle = '#c9281e'
    context.font = 'bold 118px Arial, sans-serif'
    context.textAlign = 'left'
    context.fillText('LA PISCINA', 36, 250, 660)
  })
  sign.position.set(18.6, 7.55, FACE + 0.02)
  return sign
}

const toFrame = (frame: Object3D, point: Vector3) => {
  frame.updateWorldMatrix(true, false)
  return frame.worldToLocal(point)
}

/** Keeps only the triangles that pass the test, which gets their corners in metres. */
function filterTriangles(mesh: Mesh, keep: (corners: Vector3[]) => boolean) {
  const { index, attributes } = mesh.geometry
  if (!index) return
  const kept: number[] = []
  for (let i = 0; i < index.count; i += 3) {
    const triangle = [index.getX(i), index.getX(i + 1), index.getX(i + 2)]
    const corners = triangle.map((v) => new Vector3().fromBufferAttribute(attributes.position, v))
    if (keep(corners.map((corner) => corner.applyMatrix4(mesh.matrixWorld)))) kept.push(...triangle)
  }
  mesh.geometry.setIndex(kept)
}

/** Lowers the walls and the roof of the annexe, which rise above the house in the GLBs. */
function lowerAnnexe(mesh: Mesh, main: Object3D, annexe: Object3D) {
  const { position } = mesh.geometry.attributes
  const point = new Vector3()
  for (let i = 0; i < position.count; i++) {
    point.fromBufferAttribute(position, i).applyMatrix4(mesh.matrixWorld)
    const { x, z } = toFrame(main, point.clone())
    const ceiling = annexeCeiling(toFrame(annexe, point.clone()).z)
    // Both share the wall between them, whose peak (z = -5.6) belongs to the house.
    const shared = x < 21
    if (x < ANNEXE_START || (shared && (point.y < 8.5 || Math.abs(z + 5.6) < 0.3)) || point.y <= ceiling) continue
    point.y = ceiling
    mesh.worldToLocal(point)
    position.setY(i, point.y)
  }
}

const center = ([a, b, c]: Vector3[]) => new Vector3().add(a).add(b).add(c).divideScalar(3)
/** All that is not walls. The underside of the roofs is of Granito. */
const CARPENTRY = /^(Teja|Liso|Granito|Madera|Metal|Vidrio)/

/** The old roof of the annexe starts just before the end of the one of the house (20.4). */
function isAnnexeRoof(corners: Vector3[], main: Object3D) {
  return corners.every((corner) => {
    const { x, y } = toFrame(main, corner.clone())
    return y > 8.1 && x > ANNEXE_START && (x < 20.2 || x > 21)
  })
}


function strip(building: Object3D, main: Object3D, annexe: Object3D) {
  building.updateWorldMatrix(true, true)
  const meshes: Mesh[] = []
  building.traverse((object) => object instanceof Mesh && meshes.push(object))

  for (const mesh of meshes) {
    const { name: material, map, normalMap } = mesh.material as MeshStandardMaterial
    if (material.startsWith('Teja')) TILE.setValues({ map, normalMap })
    if (CARPENTRY.test(material)) {
      filterTriangles(mesh, (corners) => {
        const inMain = toFrame(main, center(corners))
        const inAnnexe = toFrame(annexe, center(corners))
        const onMain = inMain.x > -0.5 && inMain.x < 20.5 && inMain.z > -0.6 && inMain.y < 8.25
        const onAnnexe = inAnnexe.x > -0.1 && inAnnexe.z > -0.6
        return !onMain && !onAnnexe && !isAnnexeRoof(corners, main)
      })
    } else {
      lowerAnnexe(mesh, main, annexe)
    }
  }
}

/** In colisiones.glb the building is a single mesh: what stands out of the front is removed. */
function stripCollision(building: Object3D, main: Object3D, annexe: Object3D) {
  building.updateWorldMatrix(true, true)
  building.traverse((object) => {
    if (!(object instanceof Mesh)) return
    filterTriangles(object, (corners) => {
      const { x, y, z } = toFrame(main, center(corners))
      return !(x > 0 && x < 20 && z > 0.04 && y > 5.32 && y < 8.25)
    })
    lowerAnnexe(object, main, annexe)
  })
}

/** Changes the bar in the file that has it: the one with the buildings or the one with the collisions. */
export function remodelPoolBar(root: Object3D) {
  const building = root.getObjectByName('Bar_piscina')
  const collision = root.getObjectByName('Colision_Bar_piscina')
  const target = building ?? collision
  if (!target) return

  const main = createMainFront()
  const annexe = createAnnexeFront()
  createAnnexeRoof(annexe)

  if (building) {
    strip(building, main.frame, annexe.frame)
    main.frame.add(createPoolsSign(), createBarSign())
  } else {
    stripCollision(target, main.frame, annexe.frame)
  }
  // `attach` makes up for the scale that the GLBs are compressed with.
  target.attach(main.build())
  target.attach(annexe.build())
}
