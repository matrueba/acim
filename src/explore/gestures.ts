/** Pixels a finger or the mouse can shake without it counting as a drag. */
const SHAKE = 6

/**
 * The markers lie on top of the canvas: without this, turning the wheel or
 * starting a drag on one of them would do nothing.
 */
export function passGesturesToMap(markers: HTMLElement) {
  const pass = (event: Event) => document.querySelector('.stage canvas')?.dispatchEvent(event)
  const presses = new Map<number, PointerEvent>()

  const wheel = (event: WheelEvent) => {
    event.preventDefault()
    pass(new WheelEvent('wheel', event))
  }
  const press = (event: PointerEvent) => presses.set(event.pointerId, event)
  const move = ({ pointerId, clientX, clientY }: PointerEvent) => {
    const start = presses.get(pointerId)
    if (!start || Math.hypot(clientX - start.clientX, clientY - start.clientY) < SHAKE) return
    // From here on the map captures the pointer, so the marker does not get the click.
    presses.delete(pointerId)
    pass(new PointerEvent('pointerdown', start))
  }
  const release = ({ pointerId }: PointerEvent) => presses.delete(pointerId)
  // The right button turns the map, here too.
  const noMenu = (event: Event) => event.preventDefault()

  markers.addEventListener('wheel', wheel, { passive: false })
  markers.addEventListener('pointerdown', press)
  markers.addEventListener('contextmenu', noMenu)
  // The mouse may leave the marker before it has moved enough.
  addEventListener('pointermove', move)
  addEventListener('pointerup', release)
  addEventListener('pointercancel', release)
  return () => {
    markers.removeEventListener('wheel', wheel)
    markers.removeEventListener('pointerdown', press)
    markers.removeEventListener('contextmenu', noMenu)
    removeEventListener('pointermove', move)
    removeEventListener('pointerup', release)
    removeEventListener('pointercancel', release)
  }
}
