import { Suspense, useEffect, useRef } from 'react'
import { Link } from 'react-router'
import { Credits } from '../components/Credits.tsx'
import { KeyHints, type Hint } from '../components/KeyHints.tsx'
import { LoadingScreen } from '../components/LoadingScreen.tsx'
import { Spark } from '../components/Spark.tsx'
import { useHasMouse } from '../components/useHasMouse.ts'
import { useStore } from '../store.ts'
import { usePlaces, type Place } from '../world/data.ts'
import { passGesturesToMap } from './gestures.ts'
import { markers } from './markers.ts'
import { signposts, type Signpost } from './signposts.ts'
import { storyOf } from './stories.ts'
import { StoryDialog } from './StoryDialog.tsx'
import './explore.css'

interface Props {
  placeId: string | null
  onSelect: (id: string | null) => void
}

export function Explore({ placeId, onSelect }: Props) {
  const ready = useStore((state) => state.ready)

  return (
    <main className="over-stage">
      <h1 className="sr-only">Recorre el pueblo</h1>
      <LoadingScreen />
      {ready && (
        <Suspense fallback={null}>
          <MapView placeId={placeId} onSelect={onSelect} />
        </Suspense>
      )}
      <Credits />
    </main>
  )
}

function MapView({ placeId, onSelect }: Props) {
  const places = usePlaces()
  const place = places.find(({ id }) => id === placeId)
  const hasStory = storyOf(placeId) !== undefined
  const layer = useRef<HTMLDivElement>(null)

  useEffect(() => (layer.current ? passGesturesToMap(layer.current) : undefined), [])

  return (
    <>
      <div ref={layer} className="markers">
        {places.map((p) => (
          <PlaceMarker key={p.id} place={p} selected={p.id === placeId} onSelect={onSelect} />
        ))}
        {signposts.map((signpost) => (
          <SignpostMarker key={signpost.id} signpost={signpost} onSelect={onSelect} />
        ))}
      </div>
      <PlaceList places={places} placeId={placeId} onSelect={onSelect} />
      <Legend />
      {place && !hasStory && <PlaceCard place={place} onClose={() => onSelect(null)} />}
      <StoryDialog place={place && hasStory ? place : null} onExit={() => onSelect(null)} />
    </>
  )
}

/** Registers the button so that the canvas keeps it in position. */
function useMarker(id: string) {
  const button = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    const element = button.current
    if (!element) return
    markers.set(id, element)
    return () => {
      markers.delete(id)
    }
  }, [id])

  return button
}

function PlaceMarker({ place, selected, onSelect }: { place: Place; selected: boolean; onSelect: Props['onSelect'] }) {
  const hovered = useStore((state) => state.hovered === place.id)
  const button = useMarker(place.id)

  return (
    <button
      ref={button}
      type="button"
      className="marker"
      aria-pressed={selected}
      data-hovered={hovered || undefined}
      onClick={() => onSelect(place.id)}
      onPointerEnter={() => useStore.setState({ hovered: place.id })}
      onPointerLeave={() => useStore.setState({ hovered: null })}
    >
      <span>{place.name}</span>
    </button>
  )
}

function SignpostMarker({ signpost, onSelect }: { signpost: Signpost; onSelect: Props['onSelect'] }) {
  return (
    <button
      ref={useMarker(signpost.id)}
      type="button"
      className="marker signpost"
      aria-label={`Por aquí se va a ${signpost.text}`}
      onClick={() => onSelect(signpost.placeId)}
    >
      <span>
        <svg className="icon" viewBox="0 0 16 16" aria-hidden="true">
          <path d="M2.5 8h10.5M8.5 3.5 13 8l-4.5 4.5" />
        </svg>
        {signpost.text}
      </span>
    </button>
  )
}

function PlaceList({ places, placeId, onSelect }: Props & { places: Place[] }) {
  const panel = useRef<HTMLDetailsElement>(null)

  const select = (id: string) => {
    onSelect(id)
    // On narrow screens the list would cover the village.
    if (panel.current && matchMedia('(max-width: 48rem)').matches) panel.current.open = false
  }

  return (
    <details ref={panel} className="places">
      <summary className="button">
        Lugares
        <svg className="icon" viewBox="0 0 16 16" aria-hidden="true">
          <path d="M3.5 6 8 10.5 12.5 6" />
        </svg>
      </summary>
      <ul>
        {places.map(({ id, name }) => (
          <li key={id}>
            <button type="button" aria-current={id === placeId || undefined} onClick={() => select(id)}>
              {name}
            </button>
          </li>
        ))}
      </ul>
    </details>
  )
}

/** For the places that do not have a story yet. */
function PlaceCard({ place, onClose }: { place: Place; onClose: () => void }) {
  const hasMouse = useHasMouse()

  return (
    <section className="place-card" aria-labelledby="place-title" aria-live="polite">
      <h2 id="place-title">{place.name}</h2>
      <p>{place.text}</p>
      {hasMouse && (
        <Link className="button button-dark" to={`/vive?sitio=${place.id}`}>
          Verlo a pie
          <Spark />
        </Link>
      )}
      <button type="button" className="place-card-close" aria-label="Cerrar" onClick={onClose}>
        <svg className="icon" viewBox="0 0 16 16" aria-hidden="true">
          <path d="M3 3l10 10M13 3L3 13" />
        </svg>
      </button>
    </section>
  )
}

const HINTS: Hint[] = [
  {
    action: 'Moverte (o arrastra)',
    keys: [
      ['W', 'A', 'S', 'D'],
      ['←', '↑', '↓', '→'],
    ],
  },
  { action: 'Girar (o botón derecho)', keys: [['Q', 'E']] },
  { action: 'Inclinar (arrastrando)', keys: [['Botón central']] },
  { action: 'Acercarte', keys: [['Rueda']] },
]

function Legend() {
  const moved = useStore((state) => state.moved)
  const hasMouse = useHasMouse()

  if (hasMouse) {
    return (
      <div className="legend">
        <KeyHints hints={HINTS} />
      </div>
    )
  }
  // There is less room on a phone: once they have moved, they know how to.
  if (moved) return null
  return <p className="legend">Arrastra con un dedo para moverte y con dos para acercarte y girar.</p>
}
