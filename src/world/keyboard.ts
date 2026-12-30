/*
 * It goes by the physical position of the key (event.code), so it also works on
 * keyboards that are not QWERTY.
 */
const pressed = new Set<string>()

const FORWARD = ['KeyW', 'ArrowUp']
const BACK = ['KeyS', 'ArrowDown']
const RIGHT = ['KeyD', 'ArrowRight']
const LEFT = ['KeyA', 'ArrowLeft']
const TURN_LEFT = ['KeyQ']
const TURN_RIGHT = ['KeyE']
const RUN = ['ShiftLeft', 'ShiftRight']

const any = (keys: string[]) => (keys.some((key) => pressed.has(key)) ? 1 : 0)

/** Where the visitor wants to go, just as fast diagonally as straight ahead. */
export function readMovement() {
  const right = any(RIGHT) - any(LEFT)
  const forward = any(FORWARD) - any(BACK)
  const length = Math.hypot(right, forward) || 1
  return {
    right: right / length,
    forward: forward / length,
    /** 1 to the left, -1 to the right. */
    turn: any(TURN_LEFT) - any(TURN_RIGHT),
    running: any(RUN) === 1,
  }
}

export function listenToKeyboard() {
  const press = ({ code, ctrlKey, metaKey, altKey }: KeyboardEvent) => {
    // Ctrl+D or Alt+Left belong to the browser.
    if (!ctrlKey && !metaKey && !altKey) pressed.add(code)
  }
  const release = ({ code }: KeyboardEvent) => pressed.delete(code)
  // Switching windows swallows the keyup, and it would keep walking on its own.
  const releaseAll = () => pressed.clear()

  addEventListener('keydown', press)
  addEventListener('keyup', release)
  addEventListener('blur', releaseAll)
  document.addEventListener('pointerlockchange', releaseAll)
  return () => {
    removeEventListener('keydown', press)
    removeEventListener('keyup', release)
    removeEventListener('blur', releaseAll)
    document.removeEventListener('pointerlockchange', releaseAll)
    releaseAll()
  }
}
