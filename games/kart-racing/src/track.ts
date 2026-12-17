import { CatmullRomCurve3, Vector3 } from 'three'

export interface TrackSample {
  pos: Vector3
  tangent: Vector3
  right: Vector3
  s: number
}

export const TRACK_HALF_WIDTH = 5.4
export const TRACK_SAMPLES = 240

const CONTROL_POINTS: readonly [number, number, number][] = [
  [0, 0, 36],
  [0, 0, 6],
  [6, 0, -24],
  [28, 0, -40],
  [54, 0, -24],
  [50, 0, 6],
  [28, 0, 12],
  [24, 0, 34],
  [44, 0, 52],
  [26, 0, 74],
  [-4, 0, 64],
  [-10, 0, 48],
]

export interface Circuit {
  curve: CatmullRomCurve3
  samples: TrackSample[]
  totalLength: number
  boostPads: { s: number; lateral: number }[]
  itemRows: { s: number; laterals: number[] }[]
  stars: { s: number; lateral: number }[]
}

export function createCircuit(): Circuit {
  const curve = new CatmullRomCurve3(
    CONTROL_POINTS.map(([x, y, z]) => new Vector3(x, y, z)),
    true,
    'catmullrom',
    0.5,
  )
  const totalLength = curve.getLength()
  const up = new Vector3(0, 1, 0)
  const samples: TrackSample[] = []

  for (let i = 0; i < TRACK_SAMPLES; i++) {
    const u = i / TRACK_SAMPLES
    const pos = curve.getPointAt(u)
    const tangent = curve.getTangentAt(u).setY(0).normalize()
    const right = new Vector3().crossVectors(tangent, up).normalize()
    samples.push({ pos, tangent, right, s: u * totalLength })
  }

  const boostPads = [
    { s: totalLength * 0.14, lateral: -1.4 },
    { s: totalLength * 0.31, lateral: 1.5 },
    { s: totalLength * 0.49, lateral: 0 },
    { s: totalLength * 0.67, lateral: -1.6 },
    { s: totalLength * 0.84, lateral: 1.4 },
    { s: totalLength * 0.94, lateral: 0 },
  ]

  const itemRows = [
    { s: totalLength * 0.08, laterals: [-2.2, 0, 2.2] },
    { s: totalLength * 0.25, laterals: [-2.2, 0, 2.2] },
    { s: totalLength * 0.43, laterals: [-2.2, 0, 2.2] },
    { s: totalLength * 0.6, laterals: [-2.2, 0, 2.2] },
    { s: totalLength * 0.77, laterals: [-2.2, 0, 2.2] },
  ]

  const stars = Array.from({ length: 18 }, (_, i) => ({
    s: totalLength * ((i + 0.5) / 18),
    lateral: Math.sin(i * 1.4) * 2.4,
  }))

  return { curve, samples, totalLength, boostPads, itemRows, stars }
}

export function sampleAt(circuit: Circuit, s: number): TrackSample {
  const { samples, totalLength } = circuit
  const wrapped = ((s % totalLength) + totalLength) % totalLength
  const exactIndex = (wrapped / totalLength) * samples.length
  const i0 = Math.floor(exactIndex) % samples.length
  const i1 = (i0 + 1) % samples.length
  const alpha = exactIndex - Math.floor(exactIndex)
  const a = samples[i0]
  const b = samples[i1]
  return {
    pos: a.pos.clone().lerp(b.pos, alpha),
    tangent: a.tangent.clone().lerp(b.tangent, alpha).normalize(),
    right: a.right.clone().lerp(b.right, alpha).normalize(),
    s: wrapped,
  }
}

export function projectOnTrack(circuit: Circuit, x: number, z: number, hintIndex?: number) {
  const { samples } = circuit
  let bestIndex = 0
  let bestDistSq = Infinity

  const start = hintIndex !== undefined ? -18 : 0
  const end = hintIndex !== undefined ? 18 : samples.length - 1
  for (let offset = start; offset <= end; offset++) {
    const idx = hintIndex !== undefined
      ? ((hintIndex + offset) % samples.length + samples.length) % samples.length
      : offset
    const p = samples[idx].pos
    const dx = x - p.x
    const dz = z - p.z
    const dSq = dx * dx + dz * dz
    if (dSq < bestDistSq) {
      bestDistSq = dSq
      bestIndex = idx
    }
  }

  // Fallback global search if hint drifted far
  if (hintIndex !== undefined && bestDistSq > 220) {
    return projectOnTrack(circuit, x, z)
  }

  const sample = samples[bestIndex]
  const dx = x - sample.pos.x
  const dz = z - sample.pos.z
  const along = dx * sample.tangent.x + dz * sample.tangent.z
  const lateral = dx * sample.right.x + dz * sample.right.z
  const s = ((sample.s + along) % circuit.totalLength + circuit.totalLength) % circuit.totalLength

  return { index: bestIndex, s, lateral, sample }
}

export function computeLapDelta(prevS: number, nextS: number, totalLength: number) {
  const half = totalLength / 2
  if (prevS > totalLength - half * 0.5 && nextS < half * 0.5) return 1
  if (prevS < half * 0.5 && nextS > totalLength - half * 0.5) return -1
  return 0
}
