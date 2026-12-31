import { Link } from 'react-router'
import { Spark } from '../components/Spark.tsx'
import './home.css'

export function Home() {
  return (
    <main className="home">
      <h1>Conoce Pedroso</h1>
      <p>Conoce el pueblo más encantador de Cáceres en una experiencia única</p>
      <div className="home-actions">
        <Link className="button" to="/recorre">
          Recorre el pueblo
          <Spark />
        </Link>
        <Link className="button" to="/vive">
          Vive Pedroso
          <Spark />
        </Link>
      </div>
    </main>
  )
}
