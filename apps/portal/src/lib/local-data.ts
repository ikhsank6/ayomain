import type { Child, GameResult } from '@platform/shared-types'
import { avatars } from './strings'
import { findGame } from './games'
import { newGarden, restoreGarden, type Garden, type StoredGarden } from './world/garden'

export const localDataKey = 'ayomain.local.v1'
interface Session {
  id: string
  childId: string
  slug: string
  title: string
  started_at: string
  duration_seconds: number
  result: GameResult | null
}

interface LocalData {
  children: Child[]
  activeChildId: string | null
  sessions: Session[]
  gardens?: Record<string, StoredGarden>
}

export class LocalError extends Error {}

function read(): LocalData {
  try {
    const raw = localStorage.getItem(localDataKey)
    if (raw === null) return { children: [], activeChildId: null, sessions: [] }
    const data: LocalData = JSON.parse(raw)
    if (!Array.isArray(data.children) || !Array.isArray(data.sessions)) throw new Error()
    return data
  } catch {
    throw new LocalError('Data AyoMain di browser belum bisa dibaca.')
  }
}

async function update(change: (data: LocalData) => void | false): Promise<void> {
  function write() {
    const data = read()
    if (change(data) === false) return
    try { localStorage.setItem(localDataKey, JSON.stringify(data)) } catch {
      throw new LocalError('Data belum bisa disimpan. Periksa ruang penyimpanan dan izin situs di browser.')
    }
  }

  return navigator.locks ? navigator.locks.request(localDataKey, write) : write()
}

export function getGarden(profileId: string | null) {
  return restoreGarden(read().gardens?.[profileId ?? 'guest'])
}

export async function updateGarden(profileId: string | null, change: (garden: Garden) => boolean) {
  const owner = profileId ?? 'guest'
  let garden = newGarden()
  let changed = false
  await update(data => {
    if (profileId && !data.children.some(child => child.id === profileId)) throw new LocalError('Profil ini sudah dihapus.')
    garden = restoreGarden(data.gardens?.[owner])
    changed = change(garden)
    if (!changed) return false
    data.gardens ??= {}
    data.gardens[owner] = garden
  })
  return { garden, changed }
}

export function newLocalId() {
  return Array.from(crypto.getRandomValues(new Uint32Array(4)), value => value.toString(16).padStart(8, '0')).join('')
}

export function getProfiles() {
  const { children, activeChildId } = read()
  return { children, activeChildId }
}

export function selectProfile(id: string | null) {
  return update(data => {
    data.activeChildId = data.children.some(profile => profile.id === id) ? id : null
  })
}

export function saveProfile(id: string | null, profile: Omit<Child, 'id'>) {
  const display_name = profile.display_name.trim()
  if (!display_name || display_name.length > 20) throw new LocalError('Gunakan nama panggilan dengan panjang 1–20 karakter.')
  if (![3, 4, 5].includes(profile.age_years) || !Object.hasOwn(avatars, profile.avatar)) {
    throw new LocalError('Pilih usia dan avatar yang tersedia.')
  }
  return update(data => {
    const index = data.children.findIndex(child => child.id === id)
    const fields = { ...profile, display_name }
    if (index !== -1) data.children[index] = { ...data.children[index], ...fields }
    else if (id !== null) throw new LocalError('Profil sudah dihapus.')
    else {
      if (data.children.length >= 5) throw new LocalError('Maksimal 5 profil anak.')
      data.children.push({ id: newLocalId(), ...fields })
    }
  })
}

export function removeProfile(id: string) {
  return update(data => {
    data.children = data.children.filter(child => child.id !== id)
    data.sessions = data.sessions.filter(session => session.childId !== id)
    if (data.gardens) delete data.gardens[id]
    if (data.activeChildId === id) data.activeChildId = null
  })
}

export function saveSession(session: Session) {
  return update(data => {
    if (!data.children.some(child => child.id === session.childId)) throw new LocalError('Profil ini sudah dihapus.')
    if (data.sessions.some(saved => saved.id === session.id)) return
    data.sessions.unshift(session)
  })
}

function completed(childId?: string) {
  return read().sessions.filter(session => session.result && (!childId || session.childId === childId))
}

export function playCounts() {
  const counts = new Map<string, number>()
  for (const session of completed()) counts.set(session.slug, (counts.get(session.slug) ?? 0) + 1)
  return counts
}

function progress(sessions: Session[]) {
  const games = new Map<string, { slug: string; title: string; highest_level: number; total_play_count: number }>()
  for (const session of sessions) {
    const current = games.get(session.slug) ?? { slug: session.slug, title: session.title, highest_level: 0, total_play_count: 0 }
    current.highest_level = Math.max(current.highest_level, session.result?.completedLevels ?? 0)
    current.total_play_count++
    games.set(session.slug, current)
  }
  return [...games.values()]
}

export function recentGames(childId: string) {
  return progress(completed(childId)).flatMap(item => {
    const game = findGame(item.slug)
    return game ? [{ ...item, game }] : []
  }).slice(0, 10)
}

export function message(error: unknown) {
  return error instanceof LocalError ? error.message : 'Ada gangguan saat memuat. Silakan coba lagi.'
}
