import { launchShell } from '@platform/game-kit/shell'
import { indexVoiceClips } from '@platform/game-kit/narrator'
import { gardenHijaiyahGame } from './scene'
import './game.css'

void launchShell({
  id: 'hijaiyah-learning',
  title: 'Taman Hijaiyah',
  instruction: 'Nyalakan 6 lentera bintang di taman dengan mengenali huruf Hijaiyah!',
  levels: 6,
  allowStandalone: import.meta.env.DEV,
  voiceClips: indexVoiceClips(import.meta.glob<string>('./voice/*.mp3', { eager: true, query: '?inline', import: 'default' })),
  build: gardenHijaiyahGame,
})
