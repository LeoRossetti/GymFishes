// Earth, plant and coral tones, already sunk into the water: calm behind fish drawn in full colour.
import type { Tone } from './kit'

export const WOOD: Tone & { cut: string; ring: string } = { base: '#4E4738', shade: '#35352D', light: '#6F654B', line: '#161C1A', cut: '#8E7B56', ring: '#5F5238' }
export const MOSS: Tone = { base: '#4C7344', shade: '#365639', light: '#6F955A', line: '#1B3225' }
export const SWORD: Tone = { base: '#3F7B58', shade: '#2D5E48', light: '#68A074', line: '#15352B' }
export const BLADE: Tone = { base: '#38765A', shade: '#2A5C4C', light: '#568F6A', line: '#15352B' }
export const STONE: Tone = { base: '#4F6769', shade: '#3A5054', light: '#6F8A88', line: '#18292D' }
export const MUD = { far: '#4C6B60', mid: '#3D574E', near: '#2F4641', deep: '#22363A', light: '#6B8A73' }
export const LEAVES: readonly Tone[] = [
  { base: '#8A6B38', shade: '#6B502A', light: '#A8874C', line: '#33260F' },
  { base: '#7E4B30', shade: '#5F3725', light: '#9B6442', line: '#2F190F' },
  { base: '#5F5C36', shade: '#494729', light: '#7C7848', line: '#26250F' },
]
/** What stands far or in front: no light left on it. */
export const FAR = '#03131C'
export const NEAR = '#07131C'

export const SAND = { far: '#9CA596', mid: '#82938A', near: '#627B7E', deep: '#42606A', light: '#C0C6AE' }
export const REEF: Tone = { base: '#5C6568', shade: '#3E4A57', light: '#8B9690', line: '#17212C' }
export const CRUST = '#7F5F78'
export const BRAIN: Tone = { base: '#A1855A', shade: '#7C6549', light: '#C2A878', line: '#3A2D22' }
export const FIRE: Tone = { base: '#A88A45', shade: '#836B3A', light: '#D3C08A', line: '#372C18' }
export const SPONGE: Tone = { base: '#A5604A', shade: '#80493E', light: '#C78468', line: '#371E1D' }
export const GORGONIA: Tone = { base: '#7C6B95', shade: '#5B4F77', light: '#A493B4', line: '#231D35' }
export const WHIP: Tone = { base: '#96584E', shade: '#6F423F', light: '#B4776A', line: '#2E1A1D' }
export const ANEMONE: Tone & { tip: string; column: string; under: string } = { base: '#9DB487', shade: '#78946F', light: '#C2D2A6', line: '#2C3A30', tip: '#CF8FA8', column: '#8E4F4C', under: '#6B3B3F' }

/** The animals of a day of 3 L: a little more colour than the ground they come out of. */
export const INK = '#0E1A14'
export const CRAB: Tone = { base: '#A8503C', shade: '#7B372A', light: '#CB7457', line: '#3C1911' }
export const SHRIMP: Tone = { base: '#E1A274', shade: '#B67548', light: '#F0C09A', line: '#663A1C' }
export const HORSE: Tone = { base: '#D9A344', shade: '#A97B34', light: '#EBC475', line: '#4F360F' }
export const JELLY: Tone & { ring: string } = { base: '#8FA9D6', shade: '#6D85BE', light: '#D3E2F6', line: '#4C5F96', ring: '#D9A6DF' }
