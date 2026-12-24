// A thin layer over WebGL2: compile the programs once, upload one mesh and one texture per fish, draw. Nothing here
// knows about swimming.
import { EYE_PUPIL, EYE_WHITE } from '@/features/fish/svg/helpers'
import { buildIndex, buildPatchIndex, FLOATS, PER_COL } from './mesh'
import { EYE_FS, EYE_VS, FIN_B, FIN_VS, SKIN_B, SKIN_VS, skinFs } from './shaders'

export type Program = { id: WebGLProgram; at: (name: string) => WebGLUniformLocation | null }
export type Rgb = readonly [number, number, number]
export type Model = { vao: WebGLVertexArrayObject; mesh: WebGLBuffer; texture: WebGLTexture }
export type Gl = NonNullable<ReturnType<typeof openGl>>

export function rgb(hex: string): Rgb {
  const n = parseInt(hex.slice(1, 7), 16)
  return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255]
}

/** Hands it to the compiler and goes on; `compiled` says when it is through. */
export function link(gl: WebGL2RenderingContext, vs: string, fs: string): Program {
  const id = gl.createProgram()
  for (const [type, source] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]] as const) {
    const shader = gl.createShader(type)
    if (!shader) throw new Error('context lost')
    gl.shaderSource(shader, source)
    gl.compileShader(shader)
    gl.attachShader(id, shader)
  }
  gl.linkProgram(id)
  const cache = new Map<string, WebGLUniformLocation | null>()
  return {
    id,
    at: (name) => {
      if (!cache.has(name)) cache.set(name, gl.getUniformLocation(id, name))
      return cache.get(name) ?? null
    },
  }
}

/** Asking for anything of a program before this holds up the page until it is compiled: half a second the first time. */
export async function compiled(gl: WebGL2RenderingContext, programs: readonly Program[]): Promise<void> {
  const parallel = gl.getExtension('KHR_parallel_shader_compile')
  const busy = (p: Program) => parallel !== null && !gl.getProgramParameter(p.id, parallel.COMPLETION_STATUS_KHR)
  while (!gl.isContextLost() && programs.some(busy)) await new Promise((done) => setTimeout(done, 8))
  for (const { id } of programs) {
    if (gl.isContextLost() || gl.getProgramParameter(id, gl.LINK_STATUS)) continue
    throw new Error((gl.getAttachedShaders(id) ?? []).map((s) => gl.getShaderInfoLog(s)).join('\n'))
  }
}

/** Everything the painter needs, or null where WebGL2 is missing (the water is then a still picture). */
export function openGl(canvas: HTMLCanvasElement, { antialias = true, alpha = false } = {}) {
  const gl = canvas.getContext('webgl2', { alpha, antialias, premultipliedAlpha: true, powerPreference: 'low-power' })
  if (!gl) return null
  const skin = link(gl, SKIN_VS, skinFs(SKIN_B))
  const fin = link(gl, FIN_VS, skinFs(FIN_B))
  const eye = link(gl, EYE_VS, EYE_FS)

  const buffer = (target: number, data: AllowSharedBufferSource) => {
    const id = gl.createBuffer()
    gl.bindBuffer(target, id)
    gl.bufferData(target, data, gl.STATIC_DRAW)
    return id
  }
  const tailFirst = buffer(gl.ELEMENT_ARRAY_BUFFER, buildIndex(false))
  const headFirst = buffer(gl.ELEMENT_ARRAY_BUFFER, buildIndex(true))
  const patchIndex = buildPatchIndex()
  const patch = buffer(gl.ELEMENT_ARRAY_BUFFER, patchIndex)

  // one grid for fins and eyes, fine enough that a long feeler bends without corners
  const GRID = 12
  const quad: number[] = []
  for (let y = 0; y < GRID; y++)
    for (let x = 0; x < GRID; x++)
      for (const [i, j] of [[0, 0], [0, 1], [1, 0], [1, 0], [0, 1], [1, 1]] as const) quad.push((x + i) / GRID, (y + j) / GRID)
  const gridVao = gl.createVertexArray()
  gl.bindVertexArray(gridVao)
  buffer(gl.ARRAY_BUFFER, new Float32Array(quad))
  gl.enableVertexAttribArray(0)
  gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0)
  gl.bindVertexArray(null)

  gl.enable(gl.BLEND)
  gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA)
  return {
    gl,
    skin,
    fin,
    eye,
    gridVao,
    gridCount: quad.length / 2,
    /** Once compiled: what never changes. */
    prime() {
      gl.useProgram(eye.id)
      gl.uniform3fv(eye.at('u_white'), rgb(EYE_WHITE))
      gl.uniform3fv(eye.at('u_pupil'), rgb(EYE_PUPIL))
      for (const p of [skin, fin, eye]) {
        gl.useProgram(p.id)
        gl.uniform1i(p.at('u_back'), 1)
      }
    },
    /** `image`: pixels to upload, or the texture of another model to share. */
    model(mesh: Float32Array<ArrayBuffer>, image: HTMLCanvasElement | WebGLTexture): Model {
      const vao = gl.createVertexArray()
      gl.bindVertexArray(vao)
      const vbo = buffer(gl.ARRAY_BUFFER, mesh)
      gl.enableVertexAttribArray(0)
      gl.vertexAttribPointer(0, 4, gl.FLOAT, false, FLOATS * 4, 0)
      gl.enableVertexAttribArray(1)
      gl.vertexAttribPointer(1, 4, gl.FLOAT, false, FLOATS * 4, 16)
      gl.bindVertexArray(null)
      if (!(image instanceof HTMLCanvasElement)) return { vao, mesh: vbo, texture: image }
      const texture = gl.createTexture()
      gl.bindTexture(gl.TEXTURE_2D, texture)
      gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true)
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, image)
      gl.generateMipmap(gl.TEXTURE_2D)
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR)
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE)
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE)
      return { vao, mesh: vbo, texture }
    },
    /** A flat picture shown about as large as it is, filled from left to right. */
    picture(width: number, height: number, repeat: boolean): { texture: WebGLTexture; put: (x: number, part: HTMLCanvasElement) => void } {
      const texture = gl.createTexture()
      gl.bindTexture(gl.TEXTURE_2D, texture)
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, width, height, 0, gl.RGBA, gl.UNSIGNED_BYTE, null)
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR)
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, repeat ? gl.REPEAT : gl.CLAMP_TO_EDGE)
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE)
      return {
        texture,
        put(x, part) {
          gl.bindTexture(gl.TEXTURE_2D, texture)
          gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true)
          const wide = Math.min(part.width, width - x)
          gl.texSubImage2D(gl.TEXTURE_2D, 0, x, 0, wide, height, gl.RGBA, gl.UNSIGNED_BYTE, part)
        },
      }
    },
    free(m: Model) {
      gl.deleteVertexArray(m.vao)
      gl.deleteBuffer(m.mesh)
      gl.deleteTexture(m.texture)
    },
    /** Columns [from, to) of the bound model. */
    columns(from: number, to: number, cols: number, headNear: boolean) {
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, headNear ? tailFirst : headFirst)
      const first = headNear ? from : cols - to
      gl.drawElements(gl.TRIANGLES, (to - from) * PER_COL, gl.UNSIGNED_SHORT, first * PER_COL * 2)
    },
    /** The bound jaw. */
    patch() {
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, patch)
      gl.drawElements(gl.TRIANGLES, patchIndex.length, gl.UNSIGNED_SHORT, 0)
    },
    /** The canvas is going away: give back what does not belong to a fish. */
    close() {
      for (const p of [skin, fin, eye]) gl.deleteProgram(p.id)
      for (const b of [tailFirst, headFirst, patch]) gl.deleteBuffer(b)
      gl.deleteVertexArray(gridVao)
    },
  }
}
