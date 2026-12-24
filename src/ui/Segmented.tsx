import { useId } from 'react'
import { motion, useReducedMotion } from 'motion/react'

type Option<T extends string> = { value: T; label: string }

type Props<T extends string> = {
  options: readonly Option<T>[]
  value: T
  onChange: (value: T) => void
  label: string
}

/** Plain words side by side: the chosen one is white over a short bar of water that slides to it. */
export function Segmented<T extends string>({ options, value, onChange, label }: Props<T>) {
  const bar = useId()
  const reduced = useReducedMotion() ?? false
  return (
    <div role="group" aria-label={label} className="-mx-2 flex">
      {options.map((o) => {
        const selected = o.value === value
        return (
          <button
            key={o.value}
            type="button"
            aria-pressed={selected}
            onClick={() => onChange(o.value)}
            className={`relative min-h-[44px] flex-1 rounded-control text-[17px] transition-colors duration-100 ${
              selected ? 'font-extrabold text-ink' : 'font-bold text-ink-2 active:text-ink'
            }`}
          >
            {o.label}
            {selected ? (
              <motion.span
                layoutId={reduced ? undefined : bar}
                transition={{ type: 'spring', duration: 0.25, bounce: 0 }}
                className="absolute bottom-1 left-1/2 -ml-[13px] h-[3px] w-[26px] rounded-full bg-water"
              />
            ) : null}
          </button>
        )
      })}
    </div>
  )
}
