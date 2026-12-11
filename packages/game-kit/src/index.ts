import Phaser from 'phaser'

export const MIN_TOUCH_PX = 56

export function computeScale(viewport: { w: number; h: number }, design: { w: number; h: number }): number {
  return Math.min(1, viewport.w / design.w, viewport.h / design.h)
}

export function createGameConfig(options: { width: number; height: number; scenes: Phaser.Types.Scenes.SceneType[] }): Phaser.Types.Core.GameConfig {
  return {
    type: Phaser.CANVAS,
    parent: 'canvas-stage',
    width: options.width,
    height: options.height,
    transparent: true,
    audio: { noAudio: true },
    scale: { mode: Phaser.Scale.RESIZE, autoCenter: Phaser.Scale.CENTER_BOTH },
    scene: options.scenes,
  }
}

export class HintLadder {
  private wrong = 0
  constructor(private options: { thresholds: [number, number] }) {}
  recordWrong(): 0 | 1 | 2 {
    this.wrong++
    if (this.wrong >= this.options.thresholds[1]) return 2
    return this.wrong >= this.options.thresholds[0] ? 1 : 0
  }
  reset() { this.wrong = 0 }
}

export function shuffle<T>(values: readonly T[], rng: () => number): T[] {
  const result = [...values]
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1))
    ;[result[i], result[j]] = [result[j], result[i]]
  }
  return result
}

export { launchGame, type Round, type GameDefinition } from './runtime'
export { Narrator } from './narrator'
