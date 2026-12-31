import { useEffect, useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router'
import { Credits } from '../components/Credits.tsx'
import { KeyHints, type Hint } from '../components/KeyHints.tsx'
import { LoadingScreen } from '../components/LoadingScreen.tsx'
import { Spark } from '../components/Spark.tsx'
import { useHasMouse } from '../components/useHasMouse.ts'
import { useStore } from '../store.ts'
import { GameMenu } from './GameMenu.tsx'
import { minimap } from './minimap.ts'
import './game.css'

export function Game() {
  return useHasMouse() ? <Play /> : <ComputerOnly />
}

const HINTS: Hint[] = [
  { action: 'Andar', keys: [['W', 'A', 'S', 'D']] },
  { action: 'Mirar', keys: [['Ratón']] },
  { action: 'Correr', keys: [['Mayús']] },
  { action: 'Pausa y menú', keys: [['Esc']] },
]

/** After Esc, Chrome takes a little over a second to let the page have the mouse again. */
const ATTEMPTS = 5
const WAIT = 400

function Play() {
  const ready = useStore((state) => state.ready && state.walkReady)
  const playing = useStore((state) => state.playing)
  const [started, setStarted] = useState(false)
  const [notice, setNotice] = useState('')
  const area = useRef<HTMLElement>(null)
  const request = useRef(0)
  const navigate = useNavigate()

  useEffect(() => {
    const onChange = () => {
      const locked = document.pointerLockElement !== null
      useStore.setState({ playing: locked })
      if (locked) setStarted(true)
    }
    document.addEventListener('pointerlockchange', onChange)
    return () => {
      document.removeEventListener('pointerlockchange', onChange)
      document.exitPointerLock()
      useStore.setState({ playing: false })
    }
  }, [])

  const play = async () => {
    const id = ++request.current
    for (let attempt = 1; id === request.current; attempt++) {
      try {
        await area.current?.requestPointerLock()
        setNotice('')
        return
      } catch {
        if (attempt === ATTEMPTS) {
          setNotice('El navegador no nos deja usar el ratón. Vuelve a pulsar.')
          return
        }
        setNotice('Un segundo, el navegador aún está soltando el ratón…')
        await new Promise((resolve) => setTimeout(resolve, WAIT))
      }
    }
  }

  const travel = (placeId: string) => {
    navigate(`/vive?sitio=${placeId}`, { replace: true })
    useStore.setState(({ respawns }) => ({ respawns: respawns + 1 }))
    void play()
  }

  return (
    <main ref={area} className="over-stage">
      <LoadingScreen />
      {ready && (
        <canvas
          ref={(element) => {
            minimap.canvas = element
          }}
          className="minimap"
          role="img"
          aria-label="Minimapa"
        />
      )}
      {ready && !playing && (
        <section className="pause" aria-labelledby="pause-title" data-started={started || undefined}>
          <h1 id="pause-title">{started ? 'En pausa' : 'Vive Pedroso'}</h1>
          <KeyHints hints={HINTS} />
          <button type="button" className="button" onClick={play}>
            {started ? 'Seguir' : 'Empezar'}
            <Spark />
          </button>
          {started && <GameMenu onTravel={travel} />}
          <p className="pause-notice" role="status">
            {notice}
          </p>
        </section>
      )}
      <Credits />
    </main>
  )
}

function ComputerOnly() {
  return (
    <main className="notice">
      <h1>Vive Pedroso se juega en el ordenador</h1>
      <p>Hacen falta teclado y ratón. Desde aquí puedes recorrer el pueblo a vista de pájaro.</p>
      <Link className="button" to="/recorre">
        Recorre el pueblo
        <Spark />
      </Link>
    </main>
  )
}
