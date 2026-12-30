import { BoxGeometry, ExtrudeGeometry, Group, Mesh, MeshStandardMaterial, Shape, type BufferGeometry } from 'three'
import type { Point } from './geometry.ts'
import { createWallFrame } from './wall.ts'

/*
 * In monumentos.glb the sports pavilion is only a roof on pillars (Pista_cubierta).
 * These are the walls that close it, under that same roof.
 */

/** Corners of the roof: the side of the bar, the road, the court and the pools. */
const CORNERS: Point[] = [[129.33, -335.43], [143.57, -313.07], [157.76, -324.18], [144.34, -345.82]]
/** Sides under the arch of the roof, which end in a gable. */
const ROAD_SIDE = 1
const POOLS_SIDE = 3

/** Heights in metres. The walls start underground because the terrain slopes. */
const FOOT = 3.3
const GROUND = 5
const EAVES = 9.92
/** What the roof rises from the eaves to the middle. */
const ARCH = 2.5

/** Enough to hide the pillars. */
const THICKNESS = 0.44

const WHITE = new MeshStandardMaterial({ color: '#f1efe8', roughness: 0.9 })
const GREEN = new MeshStandardMaterial({ color: '#2b7466', roughness: 0.6 })
const DARK_GREEN = new MeshStandardMaterial({ color: '#1d5546', roughness: 0.6 })
const GLASS = new MeshStandardMaterial({ color: '#36444d', roughness: 0.2 })

function gable(length: number) {
  const shape = new Shape().moveTo(0, 0)
  for (let i = 1; i <= 26; i++) shape.lineTo((length * i) / 26, ARCH * Math.sin((Math.PI * i) / 26))
  return new ExtrudeGeometry(shape, { depth: 0.2, bevelEnabled: false })
}

/** A side of the pavilion: x goes along it and z points outwards. */
function createSide(index: number) {
  const { frame: side, length } = createWallFrame(CORNERS[index], CORNERS[(index + 1) % CORNERS.length])

  const add = (geometry: BufferGeometry, material: MeshStandardMaterial, x: number, y: number, z: number) => {
    const mesh = new Mesh(geometry, material)
    mesh.position.set(x, y, z)
    mesh.castShadow = mesh.receiveShadow = true
    side.add(mesh)
  }

  add(new BoxGeometry(length + THICKNESS, EAVES - FOOT, THICKNESS), WHITE, length / 2, (EAVES + FOOT) / 2, 0)
  const face = THICKNESS / 2

  if (index === ROAD_SIDE || index === POOLS_SIDE) {
    add(gable(length), GREEN, 0, EAVES, -0.1)
    for (const x of [0.36, 0.64]) {
      add(new BoxGeometry(0.8, 1.2, 0.06), WHITE, length * x, EAVES + 1, 0.12)
      add(new BoxGeometry(0.6, 1, 0.06), GLASS, length * x, EAVES + 1, 0.14)
    }
  } else {
    // Downpipes, from the eaves to the ground.
    for (let i = 0; i <= 6; i++) {
      const x = 0.3 + ((length - 0.6) * i) / 6
      add(new BoxGeometry(0.12, EAVES - FOOT, 0.12), DARK_GREEN, x, (EAVES + FOOT) / 2, face + 0.06)
    }
  }

  if (index === ROAD_SIDE) {
    // The gate, with its two leaves.
    for (const x of [-1.16, 1.16]) {
      add(new BoxGeometry(2.28, 3.9, 0.1), DARK_GREEN, length * 0.7 + x, GROUND + 1.95, face + 0.03)
    }
  }
  return side
}

export const pavilion = new Group()
pavilion.name = 'Pavilion_walls'
pavilion.add(...CORNERS.map((_, i) => createSide(i)))
