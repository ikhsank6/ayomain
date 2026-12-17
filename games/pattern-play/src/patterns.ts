export const tiles = {
  redCircle: { shape: 'circle', label: 'Lingkaran merah', color: 0xe66054 },
  blueCircle: { shape: 'circle', label: 'Lingkaran biru', color: 0x508bdb },
  yellowCircle: { shape: 'circle', label: 'Lingkaran kuning', color: 0xf0bb45 },
  greenSquare: { shape: 'square', label: 'Kotak hijau', color: 0x54a873 },
  yellowSquare: { shape: 'square', label: 'Kotak kuning', color: 0xf0bb45 },
  purpleTriangle: { shape: 'triangle', label: 'Segitiga ungu', color: 0x9665bc },
  yellowTriangle: { shape: 'triangle', label: 'Segitiga kuning', color: 0xf0bb45 },
} as const

export type Tile = keyof typeof tiles

const layouts = [
  { block: ['redCircle', 'blueCircle'], length: 5, gap: 4, choices: ['blueCircle', 'redCircle', 'yellowCircle'] },
  { block: ['yellowTriangle', 'yellowSquare'], length: 5, gap: 4, choices: ['yellowSquare', 'yellowCircle', 'yellowTriangle'] },
  { block: ['greenSquare', 'greenSquare', 'redCircle'], length: 7, gap: 6, choices: ['redCircle', 'greenSquare', 'blueCircle'] },
  { block: ['yellowTriangle', 'blueCircle', 'purpleTriangle'], length: 7, gap: 6, choices: ['purpleTriangle', 'yellowTriangle', 'blueCircle'] },
  { block: ['purpleTriangle', 'redCircle', 'redCircle'], length: 7, gap: 5, choices: ['redCircle', 'purpleTriangle', 'greenSquare'] },
  { block: ['blueCircle', 'greenSquare', 'yellowTriangle'], length: 7, gap: 4, choices: ['blueCircle', 'yellowTriangle', 'greenSquare'] },
] as const satisfies readonly { block: readonly Tile[]; length: number; gap: number; choices: readonly Tile[] }[]

export function patternAt(level: number) {
  const { block, length, gap, choices } = layouts[level - 1]
  const sequence = Array.from({ length }, (_, index) => block[index % block.length])
  return { sequence, gap, blockLength: block.length, choices, answer: sequence[gap] }
}
