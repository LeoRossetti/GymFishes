import type { CompositionItem } from '@/lib/composition'
import { formatVolume } from '@/lib/format'

/** What a register was drunk from: "Copo", "2 × Copo + 300 ml". `null` when it is loose water, which the amount already says. */
export function whatOf(items: readonly CompositionItem[]): string | null {
  if (!items.some((i) => i.kind === 'bottle')) return null
  return items
    .map((i) => (i.kind === 'loose' ? formatVolume(i.amount_ml) : i.qty > 1 ? `${i.qty} × ${i.name}` : i.name))
    .join(' + ')
}
