import { create } from 'zustand'

/** What both the 3D scene and the page on top of it need to know. */
interface State {
  /** Model download, from 0 to 1. */
  progress: number
  /** The village is loaded, uploaded to the GPU and ready to be seen. */
  ready: boolean
  /** Id of the place under the pointer. */
  hovered: string | null
  /** Id of the place seen up close, once the aerial camera has got there. */
  arrivedAt: string | null
  /** The aerial camera has already been moved: the hint is no longer needed. */
  moved: boolean
  /** Collisions are in place and walking can start. */
  walkReady: boolean
  /** The pointer is locked and the visitor is walking. */
  playing: boolean
  /** Goes up every time the visitor has to return to the starting point. */
  respawns: number
}

export const useStore = create<State>()(() => ({
  progress: 0,
  ready: false,
  hovered: null,
  arrivedAt: null,
  moved: false,
  walkReady: false,
  playing: false,
  respawns: 0,
}))
