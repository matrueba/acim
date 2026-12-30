import type { ThreeEvent } from '@react-three/fiber'
import { useEffect, useMemo } from 'react'
import { Mesh, MeshBasicMaterial, type Object3D } from 'three'
import { useStore } from '../store.ts'
import { usePlaces } from './data.ts'

interface Props {
  root: Object3D
  selectable: boolean
  onSelect: (id: string) => void
}

const HIGHLIGHT = new MeshBasicMaterial({
  color: '#ffffff',
  transparent: true,
  opacity: 0.22,
  depthWrite: false,
  polygonOffset: true,
  polygonOffsetFactor: -1,
  polygonOffsetUnits: -1,
})

/** Buildings that are a place in sitios.json light up and can be clicked. */
export function Landmarks({ root, selectable, onSelect }: Props) {
  const places = usePlaces()
  const hovered = useStore((state) => state.hovered)

  const idByNode = useMemo(
    () => new Map(places.flatMap(({ id, node }) => (node ? [[node, id] as const] : []))),
    [places],
  )

  const idOf = (object: Object3D | null): string | undefined =>
    object ? (idByNode.get(object.name) ?? idOf(object.parent)) : undefined

  const highlighted = useMemo(() => {
    const node = places.find(({ id }) => id === hovered)?.node
    const meshes: Mesh[] = []
    if (node) root.getObjectByName(node)?.traverse((o) => o instanceof Mesh && meshes.push(o))
    return meshes
  }, [hovered, places, root])

  useEffect(() => {
    document.body.classList.toggle('over-place', hovered !== null)
  }, [hovered])

  useEffect(() => {
    if (!selectable) useStore.setState({ hovered: null })
  }, [selectable])

  const pointer = {
    onPointerOver: (event: ThreeEvent<PointerEvent>) => {
      event.stopPropagation()
      useStore.setState({ hovered: idOf(event.object) ?? null })
    },
    onPointerOut: () => useStore.setState({ hovered: null }),
    onClick: (event: ThreeEvent<MouseEvent>) => {
      event.stopPropagation()
      const id = idOf(event.object)
      // If the pointer has moved, the map was being dragged.
      if (id && event.delta < 6) onSelect(id)
    },
  }

  return (
    <>
      <primitive object={root} {...(selectable ? pointer : {})} />
      {highlighted.map((mesh) => (
        <mesh
          key={mesh.uuid}
          geometry={mesh.geometry}
          material={HIGHLIGHT}
          matrixAutoUpdate={false}
          matrix={mesh.matrixWorld}
          raycast={() => null}
        />
      ))}
    </>
  )
}
