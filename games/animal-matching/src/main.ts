import { launchShell } from '@platform/game-kit/shell'
import { indexVoiceClips } from '@platform/game-kit/narrator'
import { farmGame } from './scene'
import './game.css'

void launchShell({
  id: 'animal-matching',
  title: 'Cocokkan Hewan',
  instruction: 'Hewan-hewan bersembunyi di peternakan. Yuk, cari mereka!',
  levels: 6,
  allowStandalone: import.meta.env.DEV,
  voiceClips: indexVoiceClips(import.meta.glob<string>('./voice/*.mp3', { eager: true, query: '?inline', import: 'default' })),
  build: farmGame,
})
