import type { ReactNode, SVGProps } from 'react'

export type IconProps = Omit<SVGProps<SVGSVGElement>, 'children'> & {
  /** Rendered width and height in px. */
  size?: number
  /** Solid main shape — the active tab, the register tile. Pure-stroke icons ignore it. */
  filled?: boolean
}

type SvgProps = Omit<IconProps, 'filled'> & { name: string; children: ReactNode }

/**
 * One flat stroke set, 24×24, drawn in `currentColor` so it follows the text colour of its
 * parent (spec M7 §6). Every icon is decorative: the control it sits in carries the name.
 */
function Svg({ size = 24, name, children, ...rest }: SvgProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
      data-icon={name}
      {...rest}
    >
      {children}
    </svg>
  )
}

const fillOf = (filled: boolean) => (filled ? 'currentColor' : 'none')

/** The colour of what is drawn inside a shape: the line colour on an outline, cut out of a solid one. */
const inside = (filled: boolean) => (filled ? 'var(--color-bg)' : 'currentColor')

/* The tab family: a 2px outline around one shape, one short 1.7px mark inside it, solid when its tab is open. */

export function Drop({ filled = false, ...rest }: IconProps) {
  return (
    <Svg name="drop" {...rest}>
      <path d="M12 2.8C12 2.8 5 10 5 14.6a7 7 0 0 0 14 0C19 10 12 2.8 12 2.8Z" fill={fillOf(filled)} />
      <path d="M8.6 15.2a3.5 3.5 0 0 0 2.7 3" stroke={inside(filled)} strokeWidth={1.7} />
    </Svg>
  )
}

export function Trophy({ filled = false, ...rest }: IconProps) {
  return (
    <Svg name="trophy" {...rest}>
      <path d="M7 3.5h10v6a5 5 0 0 1-10 0z" fill={fillOf(filled)} />
      <path d="M7 5H3.6v1.3A3.7 3.7 0 0 0 7.2 10M17 5h3.4v1.3a3.7 3.7 0 0 1-3.6 3.7M12 14.5v3" />
      <path d="M7.8 20.8c.2-2 1.9-3.3 4.2-3.3s4 1.3 4.2 3.3z" fill={fillOf(filled)} />
    </Svg>
  )
}

export function Calendar({ filled = false, ...rest }: IconProps) {
  return (
    <Svg name="calendar" {...rest}>
      <rect x="3" y="4.5" width="18" height="16.5" rx="3.5" fill={fillOf(filled)} />
      <path d="M3.9 9.8h16.2" stroke={inside(filled)} />
      <path d="M8 2.6v3.6M16 2.6v3.6" />
      <circle cx="15.8" cy="15.4" r="1.5" fill={inside(filled)} stroke="none" />
    </Svg>
  )
}

/** A tambaqui's outline: deep body, forked tail, a fin above and one below, the eye and the gill. */
export function FishIcon({ filled = false, ...rest }: IconProps) {
  return (
    <Svg name="fish" {...rest}>
      <path
        d="M2.3 12.5C4 8.4 7.3 6.3 11 6.3c3.2 0 5.5 1.7 6.9 4.3l3.9-3.9c-1.3 3.7-1.3 7.9 0 11.6l-3.9-3.9c-1.4 2.6-3.7 4.3-6.9 4.3-3.7 0-7-2.1-8.7-6.2z"
        fill={fillOf(filled)}
      />
      <g fill="currentColor" strokeWidth={1.2}>
        <path d="M9.2 5.7C10 4 11.9 3 14.5 3c-.4 1.5-.1 2.9.9 4.3-1.9-1.1-3.9-1.6-6.2-1.6z" />
        <path d="M11.6 19.2c.5 1.3 1.6 2 3.2 2.2-.2-1.5 0-2.8.6-4-1.1.9-2.3 1.5-3.8 1.8z" />
      </g>
      <circle cx="6.8" cy="11.5" r="1.2" fill={inside(filled)} stroke="none" />
      <path d="M10.2 10c1.1 1.5 1.1 3.5 0 5" stroke={inside(filled)} strokeWidth={1.7} />
    </Svg>
  )
}

export function Plus({ filled: _filled, ...rest }: IconProps) {
  return (
    <Svg name="plus" {...rest}>
      <path d="M12 5v14" />
      <path d="M5 12h14" />
    </Svg>
  )
}

export function Flame({ filled: _filled, ...rest }: IconProps) {
  return (
    <Svg name="flame" stroke="none" {...rest}>
      <path
        d="M12 22c4.4 0 7-2.9 7-6.6 0-2.5-1.3-4.6-3.2-6.4-.3 1.6-1.2 2.7-2.3 3.2.6-3.2-.6-6.5-3.5-8.2.3 3-1.1 4.3-2.6 5.9C5.8 11.5 5 13.4 5 15.4 5 19.1 7.6 22 12 22z"
        fill="currentColor"
      />
    </Svg>
  )
}

export function Camera({ filled: _filled, ...rest }: IconProps) {
  return (
    <Svg name="camera" {...rest}>
      <path d="M4 8a2 2 0 0 1 2-2h2l1.5-2h5L16 6h2a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2z" />
      <circle cx="12" cy="13" r="3.5" />
    </Svg>
  )
}

export function Note({ filled: _filled, ...rest }: IconProps) {
  return (
    <Svg name="note" {...rest}>
      <path d="M6 3h9l5 5v13a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1z" />
      <path d="M15 3v5h5" />
      <path d="M9 13h6" />
      <path d="M9 17h4" />
    </Svg>
  )
}

export function Clock({ filled: _filled, ...rest }: IconProps) {
  return (
    <Svg name="clock" {...rest}>
      <circle cx="12" cy="12" r="9" />
      <path d="M12 7v5l3 2" />
    </Svg>
  )
}

export function Check({ filled: _filled, ...rest }: IconProps) {
  return (
    <Svg name="check" {...rest}>
      <path d="M5 12.5l5 5L19 7" />
    </Svg>
  )
}

export function Close({ filled: _filled, ...rest }: IconProps) {
  return (
    <Svg name="close" {...rest}>
      <path d="M6 6l12 12" />
      <path d="M18 6L6 18" />
    </Svg>
  )
}

export function ChevronUp({ filled: _filled, ...rest }: IconProps) {
  return (
    <Svg name="chevron-up" {...rest}>
      <path d="M6 15l6-6 6 6" />
    </Svg>
  )
}

export function ChevronLeft({ filled: _filled, ...rest }: IconProps) {
  return (
    <Svg name="chevron-left" {...rest}>
      <path d="M15 5l-7 7 7 7" />
    </Svg>
  )
}

export function Minus({ filled: _filled, ...rest }: IconProps) {
  return (
    <Svg name="minus" {...rest}>
      <path d="M5 12h14" />
    </Svg>
  )
}

export function Backspace({ filled: _filled, ...rest }: IconProps) {
  return (
    <Svg name="backspace" {...rest}>
      <path d="M20 6H9l-6 6 6 6h11a1 1 0 0 0 1-1V7a1 1 0 0 0-1-1z" />
      <path d="M11 9.5l5 5M16 9.5l-5 5" />
    </Svg>
  )
}

/** Nine dots: the keypad. */
export function Keys({ filled: _filled, ...rest }: IconProps) {
  return (
    <Svg name="keys" {...rest}>
      <path d="M6 6h.01M12 6h.01M18 6h.01M6 12h.01M12 12h.01M18 12h.01M12 18h.01" strokeWidth={3.4} />
    </Svg>
  )
}

export function Glass({ filled: _filled, ...rest }: IconProps) {
  return (
    <Svg name="glass" {...rest}>
      <path d="M6 4h12l-1.6 16H7.6z" />
      <path d="M6.8 11h10.4" />
    </Svg>
  )
}

/** ✕ on a disc: empties what is beside it. */
export function Clear({ filled: _filled, ...rest }: IconProps) {
  return (
    <Svg name="clear" {...rest}>
      <circle cx="12" cy="12" r="10" fill="currentColor" stroke="none" />
      <path d="M8.5 8.5l7 7M15.5 8.5l-7 7" stroke="var(--color-bg)" />
    </Svg>
  )
}
