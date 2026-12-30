import { Fragment } from 'react'

export interface Hint {
  action: string
  /** Each group of keys is a different way of doing the same thing. */
  keys: string[][]
}

export function KeyHints({ hints }: { hints: Hint[] }) {
  return (
    <dl className="key-hints">
      {hints.map(({ action, keys }) => (
        <div key={action}>
          <dt>
            {keys.map((group, i) => (
              <Fragment key={group.join()}>
                {i > 0 && <span>o</span>}
                {group.map((name) => (
                  <kbd key={name} data-arrow={'←↑↓→'.includes(name) || undefined}>
                    {name}
                  </kbd>
                ))}
              </Fragment>
            ))}
          </dt>
          <dd>{action}</dd>
        </div>
      ))}
    </dl>
  )
}
