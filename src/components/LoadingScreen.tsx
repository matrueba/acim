import { useStore } from '../store.ts'

/** Covers the stage until the village is ready to be seen. */
export function LoadingScreen() {
  const ready = useStore((state) => state.ready)
  const progress = useStore((state) => state.progress)

  return (
    <div className="loading" data-done={ready || undefined} aria-hidden={ready}>
      <p id="loading-text">{progress < 1 ? 'Cargando el pueblo' : 'Preparando la vista'}</p>
      <progress aria-labelledby="loading-text" max={100} value={Math.floor(progress * 100)} />
    </div>
  )
}
