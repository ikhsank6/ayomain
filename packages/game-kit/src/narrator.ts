export class Narrator {
  private clips: Record<string, string> = {}
  private muted = false
  private playback?: HTMLAudioElement
  private generation = 0

  registerClips(map: Record<string, string>) { this.clips = { ...map } }
  setMuted(value: boolean) {
    this.muted = value
    if (value) this.stop()
  }
  stop() {
    this.generation++
    this.playback?.pause()
    window.speechSynthesis?.cancel()
  }
  async say(key: string, fallbackText: string): Promise<void> {
    if (this.muted) return
    this.stop()
    const current = this.generation
    if (this.clips[key]) {
      const sound = new Audio(this.clips[key])
      this.playback = sound
      try {
        await sound.play()
        return
      } catch {
        if (current !== this.generation) return
      }
    }
    if (!window.speechSynthesis || this.muted) return
    const utterance = new SpeechSynthesisUtterance(fallbackText)
    utterance.lang = 'id-ID'
    const voice = window.speechSynthesis.getVoices().find(candidate => candidate.lang.toLowerCase().startsWith('id'))
    if (voice) utterance.voice = voice
    utterance.rate = 0.86
    window.speechSynthesis.speak(utterance)
  }
}
