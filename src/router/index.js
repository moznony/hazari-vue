import { createRouter, createWebHistory } from 'vue-router'

import Home from '../pages/Home.vue'
import About from '../pages/About.vue'
import Privacy from '../pages/Privacy.vue'
import Terms from '../pages/Terms.vue'
import Contact from '../pages/Contact.vue'

const DEFAULT_TITLE = 'Hazari Score Tracker - Free Online Card Score Keeper'

const routes = [
  { path: '/', name: 'home', component: Home, meta: { title: DEFAULT_TITLE } },
  {
    path: '/play',
    name: 'play',
    component: () => import('../pages/Play.vue'),
    meta: { title: 'Play Hazari vs Bots — Hazari Score Tracker' },
  },
  {
    path: '/room',
    name: 'room',
    component: () => import('../pages/Room.vue'),
    meta: { title: 'Friend Rooms — Hazari Score Tracker' },
  },
  {
    path: '/room/:code',
    name: 'room-code',
    component: () => import('../pages/Room.vue'),
    meta: { title: 'Join Room — Hazari Score Tracker' },
  },
  { path: '/about', name: 'about', component: About, meta: { title: 'About — Hazari Score Tracker' } },
  { path: '/privacy', name: 'privacy', component: Privacy, meta: { title: 'Privacy Policy — Hazari Score Tracker' } },
  { path: '/terms', name: 'terms', component: Terms, meta: { title: 'Terms of Service — Hazari Score Tracker' } },
  { path: '/contact', name: 'contact', component: Contact, meta: { title: 'Contact — Hazari Score Tracker' } },
  { path: '/:pathMatch(.*)*', redirect: '/' },
]

const router = createRouter({
  history: createWebHistory(),
  routes,
  scrollBehavior: () => ({ top: 0 }),
})

router.afterEach((to) => {
  document.title = to.meta?.title || DEFAULT_TITLE
})

export default router
