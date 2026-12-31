import { Component, type ReactNode } from 'react'
import { Spark } from './Spark.tsx'

interface Props {
  children: ReactNode
  /** Shown instead of the children when something in them fails. */
  fallback: ReactNode
}

export class ErrorBoundary extends Component<Props, { failed: boolean }> {
  state = { failed: false }

  static getDerivedStateFromError() {
    return { failed: true }
  }

  render() {
    return this.state.failed ? this.props.fallback : this.props.children
  }
}

/** If the 3D does not start, say so instead of leaving the screen black. */
export function LoadFailure() {
  return (
    <div className="notice" role="alert">
      <h1>No se ha podido abrir el pueblo</h1>
      <p>Puede ser la conexión, o que el navegador no tenga activada la aceleración gráfica.</p>
      <button type="button" className="button" onClick={() => location.reload()}>
        Volver a intentarlo
        <Spark />
      </button>
    </div>
  )
}
