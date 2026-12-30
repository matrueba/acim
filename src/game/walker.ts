import type { RapierCollider, RapierContext } from '@react-three/rapier'
import type { SceneData } from '../world/data.ts'

const GRAVITY = 20
const MAX_FALL_SPEED = 40
/** Gap Rapier leaves between the capsule and what it touches, to avoid snagging. */
const MARGIN = 0.02

/**
 * Takes the capsule around the village: it climbs steps, slides along walls and
 * does not scale impossible slopes. It knows nothing about keyboards or cameras.
 */
export class Walker {
  /** Position of the feet. */
  readonly feet = { x: 0, y: 0, z: 0 }
  grounded = false

  private readonly world: RapierContext['world']
  private readonly capsule: RapierCollider
  private readonly controller: ReturnType<RapierContext['world']['createCharacterController']>
  private readonly toCenter: number
  private verticalSpeed = 0

  constructor(world: RapierContext['world'], capsule: RapierCollider, body: SceneData['walk']) {
    const slope = (body.maxSlope * Math.PI) / 180
    this.world = world
    this.capsule = capsule
    this.toCenter = body.height / 2 + MARGIN

    this.controller = world.createCharacterController(MARGIN)
    this.controller.enableAutostep(body.step, body.radius / 2, false)
    this.controller.enableSnapToGround(body.step)
    this.controller.setMaxSlopeClimbAngle(slope)
    this.controller.setMinSlopeSlideAngle(slope)
  }

  place(x: number, y: number, z: number) {
    this.verticalSpeed = 0
    this.grounded = false
    this.moveTo(x, y, z)
  }

  /** Moves `dx`, `dz` metres in this frame, plus whatever it has to fall. */
  walk(dx: number, dz: number, dt: number) {
    this.verticalSpeed = this.grounded ? -1 : Math.max(this.verticalSpeed - GRAVITY * dt, -MAX_FALL_SPEED)

    this.controller.computeColliderMovement(this.capsule, { x: dx, y: this.verticalSpeed * dt, z: dz })
    const step = this.controller.computedMovement()
    this.grounded = this.controller.computedGrounded()

    const { x, y, z } = this.feet
    this.moveTo(x + step.x, y + step.y, z + step.z)
  }

  dispose() {
    this.world.removeCharacterController(this.controller)
  }

  private moveTo(x: number, y: number, z: number) {
    this.feet.x = x
    this.feet.y = y
    this.feet.z = z
    this.capsule.setTranslation({ x, y: y + this.toCenter, z })
  }
}
