import { describe, expect, it } from 'vitest'
import { clearOfHer, nextDepth } from './depth'

describe('Fred in front of her or behind', () => {
  it('knows when he is off her outline', () => {
    expect(clearOfHer(58, 13)).toBe(true) // over her back
    expect(clearOfHer(88, 95)).toBe(true) // under her belly
    expect(clearOfHer(-36, 56)).toBe(true) // in her wake
    expect(clearOfHer(204, 52)).toBe(true) // ahead of her nose
    expect(clearOfHer(80, 58)).toBe(false) // across her middle
    expect(clearOfHer(128, 38)).toBe(false) // across her face
  })

  it('changes layer only when he is clear', () => {
    expect(nextDepth('behind', 'front', { waited: 0.1, clear: false, held: false })).toBe('behind')
    expect(nextDepth('behind', 'front', { waited: 0.1, clear: true, held: false })).toBe('front')
  })

  it('gives up waiting in the end, sooner when a scene has him by the fin', () => {
    expect(nextDepth('mid', 'behind', { waited: 1, clear: false, held: false })).toBe('mid')
    expect(nextDepth('mid', 'behind', { waited: 1, clear: false, held: true })).toBe('behind')
    expect(nextDepth('mid', 'behind', { waited: 3, clear: false, held: false })).toBe('behind')
  })

  it('stays put when he is where he wants to be', () => {
    expect(nextDepth('mid', 'mid', { waited: 9, clear: true, held: true })).toBe('mid')
  })
})
