import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router'
import { Spark } from '../components/Spark.tsx'
import { useHasMouse } from '../components/useHasMouse.ts'
import { useStore } from '../store.ts'
import type { Place } from '../world/data.ts'
import { storyOf, type Block } from './stories.ts'
import './story.css'

interface Props {
  /** Place whose story is being told, or `null` if none is open. */
  place: Place | null
  onExit: () => void
}

/**
 * Story mode: the camera zooms in on the place, the village goes out of focus
 * and the card comes up on the left, with the story on the right.
 */
export function StoryDialog({ place, onExit }: Props) {
  const dialog = useRef<HTMLDialogElement>(null)
  const content = useRef<HTMLDivElement>(null)
  const arrived = useStore((state) => place !== null && state.arrivedAt === place.id)
  const hasMouse = useHasMouse()

  // On leaving, what was being read has to stay there while it fades out.
  const [last, setLast] = useState(place)
  if (place && place !== last) setLast(place)
  const story = storyOf(last?.id ?? null)

  useEffect(() => {
    if (!place) {
      dialog.current?.close()
    } else if (!dialog.current?.open) {
      dialog.current?.showModal()
      content.current?.scrollTo(0, 0)
      // This way the arrow keys and the space bar scroll the text from the start.
      content.current?.focus({ preventScroll: true })
    }
  }, [place])

  return (
    <dialog
      ref={dialog}
      className="story"
      aria-labelledby="story-title"
      data-arrived={arrived || undefined}
      onClose={() => place && onExit()}
    >
      <div className="story-veil" />
      {last && story && (
        <div ref={content} className="story-content" tabIndex={-1}>
          <aside className="story-card">
            <h2 id="story-title">{last.name}</h2>
            <dl>
              {story.facts.map(([label, value]) => (
                <div key={label}>
                  <dt>{label}</dt>
                  <dd>{value}</dd>
                </div>
              ))}
            </dl>
            {hasMouse && (
              <Link className="button button-dark" to={`/vive?sitio=${last.id}`}>
                Verlo a pie
                <Spark />
              </Link>
            )}
          </aside>
          <article className="narrative">
            {story.sample && (
              <p className="narrative-sample">
                Contenido de ejemplo: los datos, el texto y las imágenes no son reales.
              </p>
            )}
            <p className="narrative-lead">{story.lead}</p>
            {story.body.map((block, i) => (
              <Part key={i} block={block} />
            ))}
          </article>
        </div>
      )}
      <button type="button" className="button story-exit" onClick={onExit}>
        <svg className="icon" viewBox="0 0 16 16" aria-hidden="true">
          <path d="M3.5 3.5l9 9M12.5 3.5l-9 9" />
        </svg>
        Salir
      </button>
    </dialog>
  )
}

function Part({ block }: { block: Block }) {
  if (typeof block === 'string') return <p>{block}</p>
  if ('heading' in block) return <h3>{block.heading}</h3>
  return (
    <div className="narrative-photos">
      {block.photos.map(({ file, alt, caption }) => (
        <figure key={file}>
          <img src={`${import.meta.env.BASE_URL}stories/${file}`} alt={alt} loading="lazy" />
          <figcaption>{caption}</figcaption>
        </figure>
      ))}
    </div>
  )
}
