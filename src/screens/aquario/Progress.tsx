/** How far a fish is: the bar for the eye, the numbers for everybody. */
export function Progress({ share, text, onWater = false }: { share: number; text: string; onWater?: boolean }) {
  return (
    <span className="flex items-center gap-2.5">
      <span aria-hidden="true" className={`h-2 min-w-0 flex-1 overflow-hidden rounded-full ${onWater ? 'bg-ink/20' : 'bg-surface-2'}`}>
        <span
          className={`block h-full rounded-full ${onWater ? 'bg-ink' : 'bg-water'}`}
          style={{ width: share > 0 ? `max(8px, ${share * 100}%)` : 0 }}
        />
      </span>
      <span className="shrink-0 text-[13px] leading-4 font-bold tabular-nums">{text}</span>
    </span>
  )
}
