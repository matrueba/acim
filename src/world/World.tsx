import { useFrame } from '@react-three/fiber'
import { useEffect, useMemo, useRef } from 'react'
import { Vector3, type Object3D } from 'three'
import { useInstances } from './data.ts'
import { Forest } from './forest.ts'
import { Landmarks } from './Landmarks.tsx'
import { useModels } from './models.ts'

interface Props {
  /** The landmarks respond to the pointer. */
  selectable: boolean
  onSelect: (id: string) => void
}

/** Everything there is to see: the village, the road, El Palancar, the lagoon and the hills behind. */
export function World({ selectable, onSelect }: Props) {
  const { village, road, palancar, lagoon, landmarks, background, props } = useModels()

  return (
    <>
      <primitive object={village} />
      <primitive object={road} />
      <primitive object={palancar} />
      <primitive object={lagoon} />
      <primitive object={background} />
      <Landmarks root={landmarks} selectable={selectable} onSelect={onSelect} />
      <Scenery props={props} />
    </>
  )
}

function Scenery({ props }: { props: Object3D }) {
  const instances = useInstances()
  const forest = useMemo(() => new Forest(props, instances), [props, instances])
  const last = useRef(new Vector3(Infinity, 0, 0))

  useEffect(() => () => forest.dispose(), [forest])

  useFrame(({ camera }) => {
    if (camera.position.distanceTo(last.current) < 4) return
    last.current.copy(camera.position)
    forest.update(camera.position)
  })

  return <primitive object={forest.group} />
}
