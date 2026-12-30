import { Canvas } from '@react-three/fiber'
import { lazy, Suspense, useRef } from 'react'
import { Vector3 } from 'three'
import { AerialCamera } from '../explore/AerialCamera.tsx'
import { MarkerLayout } from '../explore/MarkerLayout.tsx'
import { storyOf } from '../explore/stories.ts'
import { useStore } from '../store.ts'
import { Environment } from './Environment.tsx'
import type { Focus } from './focus.ts'
import { Sun } from './Sun.tsx'
import { Warmup } from './Warmup.tsx'
import { World } from './World.tsx'

const Walk = lazy(() => import('../game/Walk.tsx'))

export type Mode = 'explore' | 'game'

interface Props {
  /** Section being viewed, or `null` if it is not one of the two 3D ones. */
  mode: Mode | null
  /** Selected place: where the camera flies to, or where walking starts from. */
  placeId: string | null
  onSelect: (id: string) => void
}

/**
 * The village in 3D. Both sections share the same canvas: loading the model and
 * uploading it to the GPU is the expensive part, and this way it is done once.
 */
export default function Stage({ mode, placeId, onSelect }: Props) {
  const focus = useRef<Focus>({ center: new Vector3(), radius: 100 })
  const arrivedAt = useStore((state) => state.arrivedAt)
  // Behind a story the village is out of focus: it may as well stay still.
  const reading = mode === 'explore' && placeId === arrivedAt && storyOf(placeId) !== undefined

  return (
    <Canvas
      shadows="percentage"
      dpr={[1, 1.5]}
      frameloop={!mode ? 'never' : reading ? 'demand' : 'always'}
      // There are hills up to 14 km away: without reversed depth, they flicker.
      gl={{ powerPreference: 'high-performance', reversedDepthBuffer: true }}
      camera={{ near: 0.1, far: 30_000 }}
    >
      <Suspense fallback={null}>
        <Environment />
        <Sun focus={focus} />
        <Warmup>
          <World selectable={mode === 'explore'} onSelect={onSelect} />
        </Warmup>
        {mode === 'explore' && (
          <>
            <AerialCamera placeId={placeId} focus={focus} />
            <MarkerLayout placeId={placeId} />
          </>
        )}
      </Suspense>
      <Suspense fallback={null}>{mode === 'game' && <Walk placeId={placeId} focus={focus} />}</Suspense>
    </Canvas>
  )
}
