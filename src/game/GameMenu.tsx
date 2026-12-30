import { Suspense, useState } from 'react'
import { usePlaces } from '../world/data.ts'

interface Props {
  onTravel: (placeId: string) => void
}

/** The next sections of the game will go here, each one in its tab. */
const TABS = [{ id: 'places', name: 'Lugares', Panel: PlacesPanel }]

/** The menu of the game, which unfolds when pausing. */
export function GameMenu({ onTravel }: Props) {
  const [selected, setSelected] = useState(TABS[0])

  return (
    <div className="game-menu">
      <div className="game-menu-tabs" role="tablist" aria-label="Menú del juego">
        {TABS.map((tab) => (
          <button
            key={tab.id}
            id={`tab-${tab.id}`}
            type="button"
            role="tab"
            aria-selected={tab === selected}
            aria-controls="game-menu-panel"
            onClick={() => setSelected(tab)}
          >
            {tab.name}
          </button>
        ))}
      </div>
      <div id="game-menu-panel" role="tabpanel" aria-labelledby={`tab-${selected.id}`}>
        <Suspense fallback={null}>
          <selected.Panel onTravel={onTravel} />
        </Suspense>
      </div>
    </div>
  )
}

function PlacesPanel({ onTravel }: Props) {
  const places = usePlaces()

  return (
    <>
      <p>Elige un lugar y apareces allí.</p>
      <ul className="destinations">
        {places.map(({ id, name }) => (
          <li key={id}>
            <button type="button" onClick={() => onTravel(id)}>
              {name}
            </button>
          </li>
        ))}
      </ul>
    </>
  )
}
