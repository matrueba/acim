import { useNavigate } from 'react-router'
import { useStore } from '../store.ts'

/** Takes the menu's place in the 3D sections and leads to the previous screen. */
export function BackButton() {
  const playing = useStore((state) => state.playing)
  const navigate = useNavigate()

  const goBack = () => {
    // React Router numbers its screens in `idx`: there is nothing behind number 0.
    if (history.state?.idx > 0) navigate(-1)
    else navigate('/', { replace: true })
  }

  return (
    <button type="button" className="button button-light back" data-hidden={playing || undefined} onClick={goBack}>
      <svg className="icon" viewBox="0 0 16 16" aria-hidden="true">
        <path d="M7.5 3l-5 5 5 5M3 8h10.5" />
      </svg>
      Atrás
    </button>
  )
}
