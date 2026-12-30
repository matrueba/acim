import { Box3, BoxGeometry, CylinderGeometry, Matrix4, Mesh, Quaternion, Vector3, type Object3D } from 'three'
import { INSTANCE_SIZE, type Instances } from '../world/data.ts'
import { pavilion } from '../world/pavilion.ts'

/**
 * Trees, rocks, tables and chairs are not in colisiones.glb: they are placed from
 * instancias.json. Here they get a simple volume.
 */
const TRUNK_RADIUS: Record<string, number> = { encina_a: 0.35, encina_b: 0.2, olivo_a: 0.28, cipres: 0.4 }
const DEFAULT_TRUNK_RADIUS = 0.25
const TRUNK_HEIGHT = 2.5
/** Part of the trunk that goes underground, so that it does not show on slopes. */
const TRUNK_BURIED = 0.5
const SOLID_FURNITURE = ['mesa', 'silla_a', 'silla_b']

export type Solid = [vertices: Float32Array, indices: Uint32Array]

/**
 * Everything one can bump into, in a single mesh. With a collider per tree there
 * would be thousands, and every physics step would take longer with nothing moving.
 */
export function createSolid(collisions: Object3D, props: Object3D, instances: Instances): Solid {
  const builder = new MeshBuilder()

  builder.add(collisions, new Matrix4())
  builder.add(pavilion, new Matrix4())

  for (const [species, copies] of Object.entries(instances.trees)) {
    const radius = TRUNK_RADIUS[species] ?? DEFAULT_TRUNK_RADIUS
    const trunk = new CylinderGeometry(radius, radius, TRUNK_HEIGHT, 8, 1, true)
    trunk.translate(0, TRUNK_HEIGHT / 2 - TRUNK_BURIED, 0)
    builder.repeat(new Mesh(trunk), copies)
  }

  for (const [name, copies] of Object.entries(instances.rocks)) {
    const rock = props.getObjectByName(name)
    if (rock) builder.repeat(rock, copies)
  }

  for (const name of SOLID_FURNITURE) {
    const copies = instances.furniture[name]
    const piece = props.getObjectByName(name)
    if (!copies || !piece) continue
    const box = new Box3().setFromObject(piece)
    const { x, y, z } = box.getSize(new Vector3())
    const volume = new BoxGeometry(x, y, z).translate(...box.getCenter(new Vector3()).toArray())
    builder.repeat(new Mesh(volume), copies)
  }

  return builder.build()
}

const UP = new Vector3(0, 1, 0)

class MeshBuilder {
  private readonly vertices: number[] = []
  private readonly indices: number[] = []

  /** Adds the meshes of an object, in metres (the ones in the GLBs are quantized). */
  add(object: Object3D, placement: Matrix4) {
    const matrix = new Matrix4()
    const point = new Vector3()

    object.updateWorldMatrix(true, true)
    object.traverse((child) => {
      if (!(child instanceof Mesh) || !child.geometry.index) return
      const { index, attributes } = child.geometry
      const first = this.vertices.length / 3
      matrix.multiplyMatrices(placement, child.matrixWorld)
      for (let i = 0; i < attributes.position.count; i++) {
        point.fromBufferAttribute(attributes.position, i).applyMatrix4(matrix)
        this.vertices.push(point.x, point.y, point.z)
      }
      for (let i = 0; i < index.count; i++) this.indices.push(first + index.getX(i))
    })
  }

  repeat(object: Object3D, copies: number[]) {
    const matrix = new Matrix4()
    const position = new Vector3()
    const rotation = new Quaternion()
    const scale = new Vector3()

    for (let i = 0; i < copies.length; i += INSTANCE_SIZE) {
      position.set(copies[i], copies[i + 1], copies[i + 2])
      rotation.setFromAxisAngle(UP, copies[i + 3])
      scale.set(copies[i + 4], copies[i + 5], copies[i + 4])
      this.add(object, matrix.compose(position, rotation, scale))
    }
  }

  build(): Solid {
    return [new Float32Array(this.vertices), new Uint32Array(this.indices)]
  }
}
