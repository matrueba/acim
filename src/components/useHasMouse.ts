import { useSyncExternalStore } from 'react'

const query = matchMedia('(any-hover: hover) and (any-pointer: fine)')

const subscribe = (notify: () => void) => {
  query.addEventListener('change', notify)
  return () => query.removeEventListener('change', notify)
}

/** Tells a computer from a phone or a tablet without a mouse. */
export const useHasMouse = () => useSyncExternalStore(subscribe, () => query.matches)
