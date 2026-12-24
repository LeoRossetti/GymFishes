// The Christmas event. Everything it draws lives in this folder, and every other file asks `isNatal()`:
// to retire it, delete the folder and the few lines that import it.
import { isDecember } from '@/lib/dates'
import './natal.css'

/** True while the event is on: December in São Paulo, so it ends by itself at midnight on 1 January. */
export function isNatal(): boolean {
  return isDecember(new Date())
}
