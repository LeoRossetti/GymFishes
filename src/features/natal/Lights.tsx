import { RED } from './hat'
import type { Bulb, Strand } from './strand'

const GLASS = 'M-1.6 1.8 C-3.1 4 -2.2 6.9 0 8.2 C2.2 6.9 3.1 4 1.6 1.8 Z'
const BOW = 'M0 0 C1.6 -2.8 5.8 -3.4 5.8 -0.4 C5.8 2.6 1.8 2.4 0 0 C-1.8 2.4 -5.8 2.6 -5.8 -0.4 C-5.8 -3.4 -1.6 -2.8 0 0 Z'
const BOW_TAILS = 'M-0.4 0.4 L-3 5 L-1.3 4.6 L-0.6 6 L0.4 1.4 L1.6 5.6 L2.4 4.2 L3.8 4.4 L0.6 0.4 Z'
const key = (b: Bulb) => `${b.x},${b.y}`

/** Every third bulb shares a phase (natal.css). */
const PHASES = [0, 1, 2] as const

/**
 * A string of lights. The cable, its bows and the unlit bulbs are one still drawing; the light itself is three more on
 * top, one per phase, and only their opacity moves. Whole `<svg>`s fade on the compositor, where shapes inside
 * one would repaint it on every frame. Under reduced motion every bulb simply stays lit.
 */
export function Lights({ strand, className, svgHeight }: { strand: Strand; className: string; svgHeight: number }) {
  const box = {
    viewBox: `0 0 ${strand.width} ${strand.height}`,
    preserveAspectRatio: 'none',
    width: '100%',
    height: svgHeight,
    'aria-hidden': true,
  } as const
  const at = (b: Bulb) => `translate(${b.x} ${b.y}) rotate(${b.deg}) scale(${strand.size})`
  return (
    <>
      <svg {...box} data-natal="luzes" className={className}>
        <path d={strand.cable} fill="none" stroke="#2F6B4F" strokeWidth={1.3} strokeLinecap="round" />
        {strand.bulbs.map((b) => (
          <g key={key(b)} transform={at(b)}>
            <path d={GLASS} fill={b.dim} stroke="#122A22" strokeWidth={0.7} />
            <rect x={-1.5} y={-0.4} width={3} height={2.6} rx={0.7} fill="#2F6B4F" stroke="#122A22" strokeWidth={0.5} />
          </g>
        ))}
        {strand.nails.map(([x, y]) => (
          <g key={x} transform={`translate(${x} ${y}) scale(${strand.size})`} strokeWidth={0.7} strokeLinejoin="round" stroke={RED.line}>
            <path d={BOW_TAILS} fill={RED.shade} />
            <path d={BOW} fill={RED.base} />
            <circle r={1.3} fill={RED.light} />
          </g>
        ))}
      </svg>
      {PHASES.map((r) => (
        <svg key={r} {...box} className={`${className} natal-brilho natal-brilho-${r}`}>
          {strand.bulbs
            .filter((_, i) => i % PHASES.length === r)
            .map((b) => (
              <g key={key(b)} transform={at(b)} fill={b.lit}>
                <ellipse cy={5} rx={6.8} ry={7.4} opacity={0.1} />
                <ellipse cy={5} rx={4.6} ry={5.4} opacity={0.16} />
                <path d={GLASS} />
                <ellipse cx={-0.9} cy={4} rx={0.55} ry={1.1} fill="#FFFFFF" opacity={0.85} />
              </g>
            ))}
        </svg>
      ))}
    </>
  )
}
