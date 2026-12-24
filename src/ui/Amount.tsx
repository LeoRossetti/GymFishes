import { formatVolume } from '@/lib/format'

/** A volume set large: the number, and its unit in a fraction of that size (em). */
export function Amount({ ml, unit = 0.48 }: { ml: number; unit?: number }) {
  const text = formatVolume(ml)
  const cut = text.lastIndexOf(' ')
  return (
    <>
      {text.slice(0, cut)}
      <span className="tracking-normal" style={{ fontSize: `${unit}em` }}>
        {text.slice(cut)}
      </span>
    </>
  )
}
