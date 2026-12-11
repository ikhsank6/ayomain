import { launchShell } from '@platform/game-kit/shell'
import { indexVoiceClips } from '@platform/game-kit/narrator'
import { stationGame } from './scene'
import './game.css'

void launchShell({
  id: 'alphabet-learning',
  title: 'Kenali Huruf',
  instruction: 'Kereta huruf datang membawa peti rahasia. Yuk, pilih huruf yang cocok!',
  levels: 6,
  allowStandalone: import.meta.env.DEV,
  voiceClips: indexVoiceClips(import.meta.glob<string>('./voice/*.mp3', { eager: true, query: '?inline', import: 'default' })),
  build: stationGame,
})
