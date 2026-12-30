import { NavLink } from 'react-router'

export function Menu() {
  return (
    <header className="menu">
      <nav aria-label="Principal">
        <NavLink to="/" end>
          Inicio
        </NavLink>
        <NavLink to="/recorre">Recorre el pueblo</NavLink>
        <NavLink to="/vive">Vive Pedroso</NavLink>
      </nav>
    </header>
  )
}
