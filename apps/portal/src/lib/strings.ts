export const strings = {
  name: 'AyoMain!',
  home: 'Beranda',
  games: 'Semua Game',
  categories: 'Kategori',
  play: 'Mainkan',
  tryAgain: 'Coba lagi',
  loading: 'Sedang memuat…',
  loadError: 'Ada gangguan saat memuat. Silakan coba lagi.',
  guestGreeting: 'Halo, teman!',
  recent: 'Terakhir Dimainkan',
  search: 'Cari game…',
  minutes: 'menit',
  age: 'Usia',
  free: 'Gratis',
}

export const avatars: Record<string, { symbol: string; name: string }> = {
  rabbit: { symbol: '🐰', name: 'Kelinci' }, bear: { symbol: '🐻', name: 'Beruang' },
  cat: { symbol: '🐱', name: 'Kucing' }, frog: { symbol: '🐸', name: 'Katak' },
  fox: { symbol: '🦊', name: 'Rubah' }, panda: { symbol: '🐼', name: 'Panda' },
  koala: { symbol: '🐨', name: 'Koala' }, lion: { symbol: '🦁', name: 'Singa' },
}
export const difficulties = { easy: 'Mudah', medium: 'Sedang', hard: 'Menantang' }
export const categoryArt: Record<string, { icon: string; accent: string }> = {
  matematika: { icon: '🔢', accent: 'yellow' }, lingkungan: { icon: '🌱', accent: 'mint' },
  bahasa: { icon: '📚', accent: 'lavender' }, logika: { icon: '🧩', accent: 'peach' },
  memori: { icon: '💡', accent: 'blue' }, kreativitas: { icon: '🎨', accent: 'pink' },
}
