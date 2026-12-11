<script setup lang="ts">
import { onMounted, reactive, ref } from 'vue'
import { useRouter } from 'vue-router'
import { Plus } from 'lucide-vue-next'
import type { Child } from '@platform/shared-types'
import ConfirmDialog from '../components/ConfirmDialog.vue'
import { useChildStore } from '../stores/child'
import { avatars } from '../lib/strings'
import { message, removeProfile, saveProfile } from '../lib/local-data'

const child = useChildStore()
const router = useRouter()
const error = ref('')
const busy = ref(false)
const editing = ref<string | 'new' | null>(null)
const removing = ref<Child>()
const empty = { display_name: '', age_years: 3, avatar: 'rabbit' }
const form = reactive({ ...empty })

onMounted(() => {
  try { child.load() } catch (issue) { error.value = message(issue) }
})

async function run(work: () => Promise<void>) {
  if (busy.value) return
  error.value = ''
  busy.value = true
  try { await work() } catch (issue) { error.value = message(issue) }
  finally { busy.value = false }
}

function choose(id: string | null) {
  return run(async () => {
    if (id || child.active) await child.select(id)
    await router.push('/beranda')
  })
}

function edit(profile?: Child) {
  editing.value = profile?.id ?? 'new'
  const { display_name, age_years, avatar } = profile ?? empty
  Object.assign(form, { display_name, age_years, avatar })
  error.value = ''
}

function save() {
  const id = editing.value
  if (!id) return
  return run(async () => {
    const { display_name, age_years, avatar } = form
    await saveProfile(id === 'new' ? null : id, { display_name, age_years, avatar })
    child.load()
    editing.value = null
  })
}

function remove() {
  const profile = removing.value
  removing.value = undefined
  if (!profile) return
  return run(async () => {
    await removeProfile(profile.id)
    child.load()
    if (editing.value === profile.id) editing.value = null
  })
}
</script>
<template>
  <section class="wrap interior">
    <div class="page-title"><h1>Siapa yang bermain?</h1><p>Pilih profil untuk menyimpan progres di browser ini.</p></div>
    <p v-if="error" class="error" role="alert">{{ error }}</p>
    <div class="profile-grid">
      <div v-for="profile in child.children" :key="profile.id" class="panel">
        <button class="profile-card" type="button" :disabled="busy" @click="choose(profile.id)">
          <span class="avatar-large" aria-hidden="true">{{ avatars[profile.avatar]?.symbol }}</span>
          <strong>{{ profile.display_name }}</strong>
          <small>{{ profile.age_years }} tahun</small>
        </button>
        <div class="actions profile-actions">
          <button type="button" class="btn ghost" :aria-label="'Ubah ' + profile.display_name" @click="edit(profile)">Ubah</button>
          <button type="button" class="btn ghost red-text" :aria-label="'Hapus ' + profile.display_name" @click="removing = profile">Hapus</button>
        </div>
      </div>
      <button v-if="child.children.length < 5" class="profile-card panel" type="button" @click="edit()"><span class="feature-icon mint"><Plus /></span><strong>Tambah profil</strong></button>
    </div>
    <form v-if="editing" class="panel padded form-stack" @submit.prevent="save">
      <h2>{{ editing === 'new' ? 'Tambah profil' : 'Ubah profil' }}</h2>
      <label>Nama panggilan<input v-model="form.display_name" required maxlength="20"></label>
      <label>Usia<select v-model.number="form.age_years"><option v-for="age in [3, 4, 5]" :key="age" :value="age">{{ age }} tahun</option></select></label>
      <fieldset><legend>Pilih avatar</legend><div class="avatar-options">
        <label v-for="(avatar, key) in avatars" :key="key" class="avatar-option"><input v-model="form.avatar" type="radio" name="avatar" :value="key" :aria-label="avatar.name"><span aria-hidden="true">{{ avatar.symbol }}</span></label>
      </div></fieldset>
      <div class="actions"><button class="btn primary" :disabled="busy">Simpan Profil</button><button class="btn ghost" type="button" @click="editing = null">Batal</button></div>
    </form>
    <button class="btn ghost" :disabled="busy" @click="choose(null)">Bermain sebagai tamu</button>
    <ConfirmDialog v-if="removing" :title="'Hapus ' + removing.display_name + '?'" description="Semua progres dan riwayat profil ini akan dihapus." action="Hapus" @cancel="removing = undefined" @confirm="remove" />
  </section>
</template>
<style scoped>
.profile-card { width: 100%; }
.profile-actions { justify-content: center; padding: 0 .5rem .75rem; }
form { max-width: 38rem; margin: 1rem 0; }
</style>
