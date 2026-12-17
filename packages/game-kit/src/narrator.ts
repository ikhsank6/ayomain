export class Narrator {
  private playback = new Audio()
  private muted = false
  private utterance?: SpeechSynthesisUtterance

  constructor(private clips: Readonly<Record<string, string>> = {}, private speechLanguage?: string) {}

  setMuted(value: boolean) {
    this.muted = value
    if (value) this.stop()
  }
  stop() {
    this.playback.pause()
    if (this.utterance) {
      window.speechSynthesis?.cancel()
      this.utterance = undefined
    }
  }

  say(key: string, text?: string) {
    if (this.muted) return
    this.stop()
    const source = this.clips[key]
    if (source) {
      this.playback.src = source
      void this.playback.play().catch(() => {})
    } else if (text && this.speechLanguage && window.speechSynthesis && window.SpeechSynthesisUtterance) {
      const utterance = new SpeechSynthesisUtterance(text)
      utterance.lang = this.speechLanguage
      utterance.rate = 0.85
      this.utterance = utterance
      window.speechSynthesis.speak(utterance)
    }
  }
}

export function indexVoiceClips(files: Record<string, string>) {
  return Object.fromEntries(Object.entries(files).map(([path, source]) => [path.slice(path.lastIndexOf('/') + 1, -'.mp3'.length), source]))
}
