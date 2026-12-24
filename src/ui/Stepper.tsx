type Props = {
  label: string
  prevLabel: string
  nextLabel: string
  prevDisabled?: boolean
  nextDisabled: boolean
  onPrev: () => void
  onNext: () => void
  /** Heads a section: the label big on the left, both arrows on the right. */
  title?: boolean
}

function Arrow({ to, label, disabled, onClick }: { to: 'prev' | 'next'; label: string; disabled: boolean; onClick: () => void }) {
  return (
    <button
      type="button"
      aria-label={label}
      disabled={disabled}
      onClick={onClick}
      className="flex size-11 shrink-0 items-center justify-center rounded-control transition-transform duration-100 ease-out active:scale-90 disabled:opacity-35"
    >
      <svg width={24} height={24} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.4} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d={to === 'prev' ? 'M15 5l-7 7 7 7' : 'M9 5l7 7-7 7'} />
      </svg>
    </button>
  )
}

/** The date, month and period steppers of Histórico and Ranking. The arrows' glyphs, not their boxes, meet the margins. */
export function Stepper({ label, prevLabel, nextLabel, prevDisabled = false, nextDisabled, onPrev, onNext, title = false }: Props) {
  const prev = <Arrow to="prev" label={prevLabel} disabled={prevDisabled} onClick={onPrev} />
  const next = <Arrow to="next" label={nextLabel} disabled={nextDisabled} onClick={onNext} />
  if (title) {
    return (
      <div className="-mr-3 flex items-center">
        <h2 aria-live="polite" className="min-w-0 flex-1 truncate text-[22px] leading-7 font-extrabold tracking-[-0.3px]">
          {label}
        </h2>
        {prev}
        {next}
      </div>
    )
  }
  return (
    <div className="-mx-3 flex items-center">
      {prev}
      <p aria-live="polite" className="min-w-0 flex-1 truncate text-center text-[17px] leading-6 font-extrabold first-letter:uppercase">
        {label}
      </p>
      {next}
    </div>
  )
}
