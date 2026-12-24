import { formatVolume } from './format'
import { gapText } from './gap'
import { STRINGS } from './strings'

/** The sentence under a placar: who is ahead while the day or period still runs, who won once it is `over`. */
export function resultText(myMl: number, partnerMl: number, partnerName: string, over: boolean): string | null {
  if (!over || (myMl === 0 && partnerMl === 0)) return gapText(myMl, partnerMl, partnerName)
  if (myMl === partnerMl) return STRINGS.ranking.empate
  const winner = myMl > partnerMl ? STRINGS.hoje.voce : partnerName
  return STRINGS.ranking.venceuPor(winner, formatVolume(Math.abs(myMl - partnerMl)))
}
