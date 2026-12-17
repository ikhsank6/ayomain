import { launchShell } from '@platform/game-kit/shell'
import { indexVoiceClips } from '@platform/game-kit/narrator'
import { workshopGame } from './scene'
import './game.css'

void launchShell({
  id: 'shape-builder',
  title: 'Bengkel Balok',
  instruction: 'Rakit 6 mainan kayu 3D dengan mencocokkan bentuk dan warnanya!',
  levels: 6,
  allowStandalone: import.meta.env.DEV,
  voiceClips: indexVoiceClips(import.meta.glob<string>('./voice/*.mp3', { eager: true, query: '?inline', import: 'default' })),
  build: workshopGame,
})
