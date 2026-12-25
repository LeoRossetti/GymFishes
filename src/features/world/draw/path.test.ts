import { describe, expect, it } from 'vitest'
import { linesOf as flat } from './path'

const linesOf = (d: string) => flat(d).map((line) => Array.from({ length: line.length / 2 }, (_, i) => [line[2 * i]!, line[2 * i + 1]!] as const))

const box = (d: string) => {
  const all = linesOf(d).flat()
  return [Math.min(...all.map((p) => p[0])), Math.min(...all.map((p) => p[1])), Math.max(...all.map((p) => p[0])), Math.max(...all.map((p) => p[1]))].map((v) => Math.round(v * 10) / 10)
}

describe('a path as points', () => {
  it('straight ones, from anywhere and from where it is', () => {
    expect(linesOf('M10 20 L30 40 H50 V60 Z')).toEqual([[[10, 20], [30, 40], [50, 40], [50, 60], [10, 20]]])
    expect(linesOf('m10 20 l20 20 h20 v20 z')).toEqual([[[10, 20], [30, 40], [50, 40], [50, 60], [10, 20]]])
    // more pairs after the first are lines, too
    expect(linesOf('M0 0 5 5 10 0')).toEqual([[[0, 0], [5, 5], [10, 0]]])
  })

  it('several in one, also one that goes on from where another closed', () => {
    expect(linesOf('M0 0 L4 0 Z M9 9 L8 8')).toEqual([[[0, 0], [4, 0], [0, 0]], [[9, 9], [8, 8]]])
    expect(linesOf('M1 1 L4 0 Z L5 5')[1]).toEqual([[1, 1], [5, 5]])
  })

  it('curves end where they should and reach no further than they do', () => {
    // half of a height of 40 pulls to 30, a corner of 40 to 20
    expect(box('M0 0 C0 40 60 40 60 0')).toEqual([0, 0, 60, 30])
    expect(box('M0 0 Q30 40 60 0')).toEqual([0, 0, 60, 20])
    expect(box('M10 5 c0 40 60 40 60 0')).toEqual([10, 5, 70, 35])
    expect(box('M10 5 q30 40 60 0')).toEqual([10, 5, 70, 25])
  })

  it('smooth ones go on the way they came', () => {
    expect(box('M0 0 C0 40 60 40 60 0 S120 -40 120 0')).toEqual([0, -30, 120, 30])
    expect(box('M0 0 Q30 40 60 0 T120 0')).toEqual([0, -20, 120, 20])
    expect(box('M0 0 q30 40 60 0 t60 0')).toEqual([0, -20, 120, 20])
  })

  it('arcs: a circle in two halves, the long and the short way round', () => {
    expect(box('M10 10 a5 5 0 1 0 10 0 a5 5 0 1 0 -10 0')).toEqual([10, 5, 20, 15])
    expect(box('M0 0 A10 10 0 0 1 20 0')).toEqual([0, -10, 20, 0])
    expect(box('M0 0 A10 10 0 0 0 20 0')).toEqual([0, 0, 20, 10])
    // one too small for its way grows until it reaches
    expect(box('M0 0 A5 5 0 0 1 20 0')).toEqual([0, -10, 20, 0])
    expect(box('M0 0 A20 10 90 0 1 20 0')).toEqual([0, -20, 20, 0])
  })
})
