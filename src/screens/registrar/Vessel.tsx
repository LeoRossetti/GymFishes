/** Flat fills and one light outline, on the same foot: each stands at its own height, so the size reads before the number. */
const GLASS = '#C9DDE8'
const LID = '#2B4760'
const MARK = '#0B1B2A'
const WATER = 'var(--color-water)'
const TOP = 'var(--color-water-hi)'

const CUP = 'M17 28h26l-3.4 33.4a2.4 2.4 0 0 1-2.4 2.1H22.8a2.4 2.4 0 0 1-2.4-2.1z'
const SQUEEZE = 'M20 26c0-3 1.8-4.6 4-5.6h12c2.2 1 4 2.6 4 5.6l-1.8 12L40 50v10.5a3 3 0 0 1-3 3H23a3 3 0 0 1-3-3V50l1.8-12z'
const JUG = 'M16 20c0-4 3-6.5 7-7.5h14c4 1 7 3.5 7 7.5v40a3.5 3.5 0 0 1-3.5 3.5h-21A3.5 3.5 0 0 1 16 60z'

/** A drawing of the bottle by how much it holds, with its emoji stuck on like a sticker. */
export function Vessel({ ml, emoji }: { ml: number; emoji?: string | null }) {
  const kind = ml <= 350 ? 'copo' : ml <= 700 ? 'squeeze' : 'garrafa'
  return (
    <span aria-hidden="true" className="relative block h-16 w-[60px]">
      <svg width="60" height="64" viewBox="0 0 60 64" data-vessel={kind} strokeLinejoin="round">
        {kind === 'copo' ? (
          <>
            <path d={CUP} fill={GLASS} fillOpacity={0.28} />
            <path d="M18 37h24l-2.5 24.4a2.4 2.4 0 0 1-2.4 2.1H22.9a2.4 2.4 0 0 1-2.4-2.1z" fill={WATER} />
            <path d="M18 37h24l-.4 3.8H18.4z" fill={TOP} />
            <path d={CUP} fill="none" stroke={GLASS} strokeWidth={1.8} />
          </>
        ) : kind === 'squeeze' ? (
          <>
            <path d={SQUEEZE} fill={WATER} />
            <path d="M20 26c0-3 1.8-4.6 4-5.6h12c2.2 1 4 2.6 4 5.6l-.5 3H20.5z" fill={TOP} />
            <path d="M23 14.6h14a1.6 1.6 0 0 1 1.6 1.6v4.2H21.4v-4.2a1.6 1.6 0 0 1 1.6-1.6z" fill={LID} />
            <path d="M27.4 8.2h5.2l.8 6.4h-6.8z" fill={GLASS} />
            <path d={SQUEEZE} fill="none" stroke={GLASS} strokeWidth={1.6} />
          </>
        ) : (
          <>
            <path d="M42 18c7-1 9 3 9 9s-2 10-8 10" fill="none" stroke={LID} strokeWidth={4.4} />
            <path d={JUG} fill={WATER} />
            <path d="M16 20c0-4 3-6.5 7-7.5h14c4 1 7 3.5 7 7.5v3H16z" fill={TOP} />
            {emoji ? null : <path d="M16 33h7M16 41h5M16 49h7" stroke={MARK} strokeOpacity={0.4} strokeWidth={1.8} />}
            <rect x={21.5} y={2.5} width={17} height={10} rx={2.5} fill={LID} />
            <path d="M27 2.5v10M33 2.5v10" stroke={MARK} strokeOpacity={0.5} strokeWidth={1.4} />
            <path d={JUG} fill="none" stroke={GLASS} strokeWidth={1.6} />
          </>
        )}
      </svg>
      {emoji ? <span className="absolute inset-x-0 bottom-[7px] text-center text-[16px] leading-none">{emoji}</span> : null}
    </span>
  )
}
