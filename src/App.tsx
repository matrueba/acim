import { lazy, Suspense, useState } from 'react'
import { BrowserRouter, Navigate, Route, Routes, useMatch, useSearchParams } from 'react-router'
import { BackButton } from './components/BackButton.tsx'
import { ErrorBoundary, LoadFailure } from './components/ErrorBoundary.tsx'
import { Menu } from './components/Menu.tsx'
import { useHasMouse } from './components/useHasMouse.ts'
import { Explore } from './explore/Explore.tsx'
import { Game } from './game/Game.tsx'
import { Home } from './home/Home.tsx'

const Stage = lazy(() => import('./world/Stage.tsx'))

export function App() {
  return (
    <BrowserRouter basename={import.meta.env.BASE_URL}>
      <Sections />
    </BrowserRouter>
  )
}

/** Visitors see the addresses, so those are in Spanish like the rest of the site. */
function Sections() {
  const inExplore = useMatch('/recorre') !== null
  const inGame = useMatch('/vive') !== null
  const hasMouse = useHasMouse()
  const mode = inExplore ? 'explore' : inGame && hasMouse ? 'game' : null

  // The place goes in the address: that way any of them can be linked to.
  const [params, setParams] = useSearchParams()
  const placeId = params.get('sitio')
  const selectPlace = (id: string | null) => setParams(id ? { sitio: id } : {}, { replace: true })

  // The 3D loads on the first visit and stays mounted from then on.
  const [opened, setOpened] = useState(false)
  if (mode && !opened) setOpened(true)

  return (
    <>
      {mode ? <BackButton /> : <Menu />}
      {/* Home does not need the 3D: if that fails, it still has to be reachable. */}
      <ErrorBoundary fallback={inExplore || inGame ? <LoadFailure /> : <Home />}>
        {opened && (
          <div className="stage" hidden={!mode}>
            <Suspense fallback={null}>
              <Stage mode={mode} placeId={placeId} onSelect={selectPlace} />
            </Suspense>
          </div>
        )}
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/recorre" element={<Explore placeId={placeId} onSelect={selectPlace} />} />
          <Route path="/vive" element={<Game />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </ErrorBoundary>
    </>
  )
}
