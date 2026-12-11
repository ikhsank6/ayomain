import type { AnimalId } from './matching'

export type Clue = 'peek' | 'shadow' | 'riddle'

export function clueFor(level: number): Clue {
  return (['peek', 'shadow', 'riddle'] as const)[(level - 1) % 3]
}

export const RIDDLES: Record<AnimalId, { text: string; sound: string }> = {
  kucing: { text: 'Aku punya kumis dan suka mengeong. Siapa aku?', sound: 'Meong, meong!' },
  anjing: { text: 'Aku suka menggonggong dan menggoyangkan ekor. Siapa aku?', sound: 'Guk, guk!' },
  sapi: { text: 'Badanku besar dan belang. Aku memberi susu. Siapa aku?', sound: 'Moooo!' },
  ayam: { text: 'Aku punya jengger merah dan suka mematuk biji. Siapa aku?', sound: 'Petok, petok!' },
  bebek: { text: 'Paruhku pipih dan aku suka berenang. Siapa aku?', sound: 'Kwek, kwek!' },
  kuda: { text: 'Aku punya surai panjang dan bisa berlari kencang. Siapa aku?', sound: 'Hiiiik!' },
  kambing: { text: 'Aku punya janggut kecil dan suka makan daun. Siapa aku?', sound: 'Mbeeek!' },
  kelinci: { text: 'Telingaku panjang dan aku suka melompat. Siapa aku?', sound: 'Cit, cit!' },
}
