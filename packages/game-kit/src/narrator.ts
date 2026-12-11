export class Narrator {
  private playback = new Audio()
  private muted = false

  constructor(private clips: Readonly<Record<string, string>> = {}) {}

  setMuted(value: boolean) {
    this.muted = value
    if (value) this.stop()
  }
  stop() {
    this.playback.pause()
  }

  say(key: string) {
    if (this.muted) return
    this.stop()
    const source = this.clips[key]
    if (!source) return
    this.playback.src = source
    void this.playback.play().catch(() => {})
  }
}

export function indexVoiceClips(files: Record<string, string>) {
  return Object.fromEntries(Object.entries(files).map(([path, source]) => [path.slice(path.lastIndexOf('/') + 1, -'.mp3'.length), source]))
}
