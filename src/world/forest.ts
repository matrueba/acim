import { DynamicDrawUsage, Group, InstancedBufferAttribute, InstancedMesh, Matrix4, Mesh, Quaternion, Vector3, type Object3D } from 'three'
import { INSTANCE_SIZE, type Instances } from './data.ts'

/**
 * How many metres from the camera each thing is drawn. Trees have three versions
 * in modelos.glb (_0 up close, _1 at mid distance, _2 far away).
 */
const RANGES: Record<keyof Instances, number[]> = {
  trees: [45, 140, Infinity],
  bushes: [300],
  rocks: [400],
  furniture: [150],
  grass: [90],
}

interface Level {
  maxDistance2: number
  /** One matrix per copy, already computed. */
  matrices: Float32Array
  /** The ones to draw now, shared by the trunk and the crown. */
  visible: InstancedBufferAttribute
  meshes: InstancedMesh[]
}

interface Species {
  copies: number[]
  levels: Level[]
}

/** Trees, bushes, grass, rocks and furniture: thousands of copies of a few dozen models. */
export class Forest {
  readonly group = new Group()
  private readonly species: Species[] = []

  constructor(props: Object3D, instances: Instances) {
    props.updateWorldMatrix(true, true)

    for (const [kind, ranges] of Object.entries(RANGES) as [keyof Instances, number[]][]) {
      for (const [name, copies] of Object.entries(instances[kind])) {
        const levels = ranges.flatMap((range, i) => {
          const model = props.getObjectByName(kind === 'trees' ? `${name}_${i}` : name)
          if (!model) {
            console.warn(`instancias.json uses "${name}", which is not in modelos.glb`)
            return []
          }
          return createLevel(model, copies, range, kind !== 'grass')
        })
        this.species.push({ copies, levels })
        for (const level of levels) this.group.add(...level.meshes)
      }
    }
  }

  /** Puts each copy in its level, depending on how far away it is. */
  update({ x, y, z }: Vector3) {
    for (const { copies, levels } of this.species) {
      const counts = levels.map(() => 0)

      for (let i = 0, copy = 0; i < copies.length; i += INSTANCE_SIZE, copy++) {
        const distance2 = (copies[i] - x) ** 2 + (copies[i + 1] - y) ** 2 + (copies[i + 2] - z) ** 2
        const n = levels.findIndex((level) => distance2 < level.maxDistance2)
        if (n < 0) continue
        const { matrices, visible } = levels[n]
        const offset = counts[n]++ * 16
        for (let k = 0; k < 16; k++) visible.array[offset + k] = matrices[copy * 16 + k]
      }

      levels.forEach(({ visible, meshes }, n) => {
        visible.clearUpdateRanges()
        visible.addUpdateRange(0, counts[n] * 16)
        visible.needsUpdate = true
        for (const mesh of meshes) {
          mesh.count = counts[n]
          mesh.visible = counts[n] > 0
        }
      })
    }
  }

  dispose() {
    for (const { levels } of this.species) for (const { meshes } of levels) for (const mesh of meshes) mesh.dispose()
  }
}

const UP = new Vector3(0, 1, 0)

function createLevel(model: Object3D, copies: number[], range: number, castShadow: boolean): Level {
  const count = copies.length / INSTANCE_SIZE
  const matrices = new Float32Array(count * 16)
  const matrix = new Matrix4()
  const position = new Vector3()
  const rotation = new Quaternion()
  const scale = new Vector3()

  for (let i = 0; i < count; i++) {
    const [x, y, z, heading, width, height] = copies.slice(i * INSTANCE_SIZE, (i + 1) * INSTANCE_SIZE)
    matrix.compose(position.set(x, y, z), rotation.setFromAxisAngle(UP, heading), scale.set(width, height, width))
    matrix.multiply(model.matrixWorld).toArray(matrices, i * 16)
  }

  const visible = new InstancedBufferAttribute(new Float32Array(count * 16), 16)
  visible.setUsage(DynamicDrawUsage)

  const meshes: InstancedMesh[] = []
  model.traverse((part) => {
    if (!(part instanceof Mesh)) return
    const mesh = new InstancedMesh(part.geometry, part.material, 0)
    mesh.instanceMatrix = visible
    mesh.name = part.name
    mesh.castShadow = castShadow
    mesh.receiveShadow = true
    // They surround the camera on all sides: never entirely out of the frame.
    mesh.frustumCulled = false
    meshes.push(mesh)
  })

  return { maxDistance2: range ** 2, matrices, visible, meshes }
}
