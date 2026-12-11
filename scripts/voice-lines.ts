import { EXAMPLE_WORDS } from '../games/alphabet-learning/src/letters'
import { RIDDLES } from '../games/animal-matching/src/clues'
import { names, numbers } from '../games/counting-fruits/src/counting'

// Prompts for the bundled clips, synthesized locally with Libra-TTS (Nina, Indonesian).
// https://huggingface.co/Ekam/Libra-TTS
// Indonesian letter names follow https://ejaan.kemendikdasmen.go.id/eyd/penggunaan-huruf/huruf-abjad/.
const pronunciation: Record<string, string> = {
  A: 'a', B: 'bé', C: 'cé', D: 'dé', E: 'é', F: 'ef', G: 'gé', H: 'ha', I: 'i', J: 'jé',
  K: 'ka', L: 'el', M: 'em', N: 'en', O: 'o', P: 'pé', Q: 'ki', R: 'er', S: 'es', T: 'té',
}

const clips: Record<string, Record<string, string>> = {
  'alphabet-learning': {
    train: 'Tut, tut! Kereta huruf siap berangkat!',
    finale: 'Hore! Kereta huruf siap berangkat!',
  },
  'animal-matching': {
    find: 'Siapa yang sembunyi?',
    finale: 'Hore! Semua hewan sudah ketemu!',
  },
  'counting-fruits': {
    'hint-more': 'Kembalikan buah yang ditandai.',
    'hint-less': 'Isi ruang kosong di keranjang.',
  },
}

for (const [letter, { word }] of Object.entries(EXAMPLE_WORDS)) {
  const name = pronunciation[letter]
  if (!name) throw new Error(`Pelafalan huruf ${letter} belum tersedia.`)
  clips['alphabet-learning'][`find-${letter}`] = `Cari huruf ${name}.`
  clips['alphabet-learning'][`retry-${letter}`] = `Coba lagi, ya. Cari huruf ${name}.`
  clips['alphabet-learning'][`word-${letter}`] = `${letter === 'Q' ? "Qur'an" : word} diawali huruf ${name}.`
}

for (const [animal, { text, sound }] of Object.entries(RIDDLES)) {
  clips['animal-matching'][`riddle-${animal}`] = text
  clips['animal-matching'][`retry-${animal}`] = `Bukan, itu ${animal}. Coba lagi!`
  clips['animal-matching'][`found-${animal}`] = `Betul! Ini ${animal}. ${sound}`
  clips['animal-matching'][`sound-${animal}`] = sound
}

for (const [fruit, name] of Object.entries(names)) {
  for (const [level, number] of numbers.entries()) {
    if (!level || (level === 3 && fruit !== 'banana')) continue
    clips['counting-fruits'][`order-${level}-${fruit}`] = `${number} ${name}.`
    clips['counting-fruits'][`delivered-${level}-${fruit}`] = `Pas! ${number} ${name}.`
  }
}

console.log(JSON.stringify(clips, null, 2))
