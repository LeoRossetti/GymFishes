import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { aimAt, newCamera } from '../camera'
import { newBackdrops, type Stand } from './backdrop'
import type { Gl } from './gl'

const plant = { svg: '<svg/>', width: 100, height: 80, x: 120, anchor: 'floor', parallax: 1, from: 500 }
vi.mock('../scenery', () => ({ backdropOf: () => ({ layers: [plant] }) }))

/** A graphics card that keeps nothing: only what stands where matters here. */
const card = { gl: { deleteTexture: () => {} }, picture: () => ({ texture: {}, put: () => {} }) } as unknown as Gl
const cam = { ...newCamera(aimAt({ biome: 'rio', top: 100, bottom: 600, fullMl: 2000, cast: [] })), x: 0 }
const river = (more: Partial<Stand>): Stand => ({ cam, bottom: 600, width: 393, height: 671, time: 0, light: new Float32Array(64), on: 1, drunk: 0, pouring: false, ...more })

describe('a piece that comes up', () => {
  beforeEach(() => {
    vi.stubGlobal('Image', class { src = ''; decode = async () => {} })
    vi.stubGlobal('URL', Object.assign(URL, { createObjectURL: () => 'blob:x', revokeObjectURL: () => {} }))
  })
  afterEach(() => void vi.unstubAllGlobals())

  const sprouting = async (on: number) => {
    const sprouted = vi.fn()
    const backdrops = newBackdrops(card, () => {}, sprouted)
    await backdrops.want('rio', 0)
    for (const drunk of [0, 600, 600, 600]) backdrops.planes(river({ on, drunk }), 1 / 60)
    return sprouted
  }

  it('says where, once, so that the fish can go and see', async () => {
    const sprouted = await sprouting(1)
    expect(sprouted).toHaveBeenCalledTimes(1)
    expect(sprouted.mock.calls[0]![0]).toMatchObject({ y: 600 })
  })

  it('says nothing with the scenery switched off: there is nothing to see', async () => {
    expect(await sprouting(0)).not.toHaveBeenCalled()
  })
})
