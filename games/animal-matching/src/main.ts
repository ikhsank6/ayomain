import { launchShell } from '@platform/game-kit/shell'
import { farmGame } from './scene'
import './game.css'

void launchShell({
  id: 'animal-matching',
  title: 'Cocokkan Hewan',
  instruction: 'Hewan-hewan bersembunyi di peternakan. Yuk, cari mereka!',
  levels: 6,
  allowStandalone: import.meta.env.DEV,
  build: farmGame,
})
