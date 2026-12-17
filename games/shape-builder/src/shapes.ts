export type ShapeId = 'kubus' | 'bola' | 'kerucut' | 'tabung'
export type ColorId = 'merah' | 'biru' | 'kuning' | 'hijau' | 'ungu'

export const SHAPE_NAMES: Record<ShapeId, string> = {
  kubus: 'Kubus',
  bola: 'Bola',
  kerucut: 'Kerucut',
  tabung: 'Tabung',
}

export const COLOR_INFO: Record<ColorId, { name: string; hex: number }> = {
  merah: { name: 'Merah', hex: 0xe65f52 },
  biru: { name: 'Biru', hex: 0x4592d6 },
  kuning: { name: 'Kuning', hex: 0xf4c542 },
  hijau: { name: 'Hijau', hex: 0x56a861 },
  ungu: { name: 'Ungu', hex: 0x8d72c9 },
}

export interface ToyPart {
  shape: ShapeId
  color: ColorId
  pos: readonly [number, number, number]
  scale: readonly [number, number, number]
  flip?: boolean
}

export interface ToyBlueprint {
  id: 'roket' | 'rumah' | 'kastil' | 'eskrim' | 'mercusuar' | 'robot'
  name: string
  parts: readonly ToyPart[]
}

export const TOY_BLUEPRINTS: readonly ToyBlueprint[] = [
  {
    id: 'roket',
    name: 'Roket',
    parts: [
      { shape: 'tabung', color: 'merah', pos: [0, 0.72, 0], scale: [0.68, 1.04, 0.68] },
      { shape: 'kerucut', color: 'kuning', pos: [0, 1.56, 0], scale: [0.76, 0.74, 0.76] },
    ],
  },
  {
    id: 'rumah',
    name: 'Rumah',
    parts: [
      { shape: 'kubus', color: 'kuning', pos: [0, 0.62, 0], scale: [1.06, 0.88, 1.06] },
      { shape: 'kerucut', color: 'merah', pos: [0, 1.44, 0], scale: [1.0, 0.84, 1.0] },
    ],
  },
  {
    id: 'kastil',
    name: 'Kastil',
    parts: [
      { shape: 'kubus', color: 'biru', pos: [0, 0.58, 0], scale: [1.14, 0.8, 0.96] },
      { shape: 'tabung', color: 'kuning', pos: [0, 1.28, 0], scale: [0.54, 0.64, 0.54] },
      { shape: 'kerucut', color: 'ungu', pos: [0, 1.88, 0], scale: [0.68, 0.64, 0.68] },
    ],
  },
  {
    id: 'eskrim',
    name: 'Es Krim',
    parts: [
      { shape: 'kerucut', color: 'kuning', pos: [0, 0.64, 0], scale: [0.7, 0.92, 0.7], flip: true },
      { shape: 'bola', color: 'merah', pos: [0, 1.26, 0], scale: [0.5, 0.5, 0.5] },
      { shape: 'bola', color: 'hijau', pos: [0, 1.84, 0], scale: [0.42, 0.42, 0.42] },
    ],
  },
  {
    id: 'mercusuar',
    name: 'Mercusuar',
    parts: [
      { shape: 'tabung', color: 'merah', pos: [0, 0.68, 0], scale: [0.64, 0.98, 0.64] },
      { shape: 'bola', color: 'kuning', pos: [0, 1.38, 0], scale: [0.42, 0.42, 0.42] },
      { shape: 'kerucut', color: 'biru', pos: [0, 1.88, 0], scale: [0.68, 0.54, 0.68] },
    ],
  },
  {
    id: 'robot',
    name: 'Robot',
    parts: [
      { shape: 'kubus', color: 'biru', pos: [0, 0.64, 0], scale: [0.98, 0.88, 0.78] },
      { shape: 'bola', color: 'kuning', pos: [0, 1.38, 0], scale: [0.45, 0.45, 0.45] },
      { shape: 'kerucut', color: 'hijau', pos: [0, 1.98, 0], scale: [0.42, 0.46, 0.42] },
    ],
  },
]

export interface BlockOption {
  shape: ShapeId
  color: ColorId
  label: string
}

const ALL_SHAPES: readonly ShapeId[] = ['kubus', 'bola', 'kerucut', 'tabung']
const ALL_COLORS: readonly ColorId[] = ['merah', 'biru', 'kuning', 'hijau', 'ungu']

export function partLabel(shape: ShapeId, color: ColorId) {
  return `${SHAPE_NAMES[shape]} ${COLOR_INFO[color].name}`
}

export function optionCount(level: number) {
  if (level <= 2) return 2
  if (level <= 4) return 3
  return 4
}

export function buildStepOptions(target: ToyPart, level: number, rng: () => number): BlockOption[] {
  const count = optionCount(level)
  const chosen: BlockOption[] = [{ shape: target.shape, color: target.color, label: partLabel(target.shape, target.color) }]
  const seen = new Set([`${target.shape}:${target.color}`])

  // Include a shape distractor of a different shape first so kids learn 3D geometry.
  const otherShapes = ALL_SHAPES.filter(shape => shape !== target.shape)
  const altShape = otherShapes[Math.floor(rng() * otherShapes.length)]
  const altColor = level >= 3 ? target.color : ALL_COLORS.find(c => c !== target.color)!
  chosen.push({ shape: altShape, color: altColor, label: partLabel(altShape, altColor) })
  seen.add(`${altShape}:${altColor}`)

  const pool: BlockOption[] = []
  for (const shape of ALL_SHAPES) {
    for (const color of ALL_COLORS) {
      if (!seen.has(`${shape}:${color}`)) pool.push({ shape, color, label: partLabel(shape, color) })
    }
  }
  while (chosen.length < count && pool.length) {
    chosen.push(pool.splice(Math.floor(rng() * pool.length), 1)[0])
  }

  for (let i = chosen.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1))
    ;[chosen[i], chosen[j]] = [chosen[j], chosen[i]]
  }
  return chosen
}
