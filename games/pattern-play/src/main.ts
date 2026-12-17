import { launchShell } from '@platform/game-kit/shell'
import manifest from '../public/manifest.json'
import { patternGame } from './scene'
import './game.css'

void launchShell({
  id: manifest.id,
  title: manifest.name,
  instruction: 'Perhatikan bentuk dan warna yang berulang. Pilih keping yang pas untuk mengisi tempat kosong.',
  levels: manifest.levels,
  allowStandalone: import.meta.env.DEV,
  voiceClips: {},
  speechLanguage: 'id-ID',
  build: patternGame,
})
