import { createApp } from 'vue'
import { createPinia } from 'pinia'
import { createRouter, createWebHistory } from 'vue-router'
import App from './App.vue'
import Landing from './views/Landing.vue'
import './styles/main.css'

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  scrollBehavior(to, from, saved) {
    if (saved) return saved
    if (to.hash) return { el: to.hash, top: 84 }
    if (to.path !== from.path) return { top: 0 }
  },
  routes: [
    { path: '/', component: Landing, meta: { fullscreen: true } },
    { path: '/games', component: () => import('./views/Catalog.vue') },
    { path: '/games/:slug', component: () => import('./views/GameDetail.vue') },
    { path: '/main/:slug', alias: '/play/:slug', component: () => import('./views/Player.vue'), meta: { fullscreen: true } },
    { path: '/beranda', component: () => import('./views/ChildHome.vue') },
    { path: '/privasi', component: () => import('./views/Privacy.vue') },
    { path: '/profil', component: () => import('./views/Profiles.vue') },
    { path: '/:pathMatch(.*)*', component: () => import('./views/NotFound.vue') },
  ],
})

const app = createApp(App)
app.use(createPinia())
app.use(router).mount('#app')

for (const type of ['gesturestart', 'gesturechange'] as const) {
  document.addEventListener(type, event => event.preventDefault(), { passive: false })
}
document.addEventListener('touchmove', event => { if (event.touches.length > 1) event.preventDefault() }, { passive: false })
document.addEventListener('wheel', event => { if (event.ctrlKey) event.preventDefault() }, { passive: false })
