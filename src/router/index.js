import { createRouter, createWebHistory } from 'vue-router'

import Home from '../pages/Home.vue'
import About from '../pages/About.vue'
import Privacy from '../pages/Privacy.vue'
import Terms from '../pages/Terms.vue'
import Contact from '../pages/Contact.vue'
import { getGuideBySlug } from '../data/guides'

const DEFAULT_TITLE = 'Hazari Score Tracker - Free Online Card Score Keeper'
const DEFAULT_DESC =
  'Free Hazari (1000) card game score tracker, complete rules guide, solo play vs AI bots, and private friend rooms with group chat. No login or gambling.'

const routes = [
  {
    path: '/',
    name: 'home',
    component: Home,
    meta: { title: DEFAULT_TITLE, description: DEFAULT_DESC },
  },
  {
    path: '/play',
    name: 'play',
    component: () => import('../pages/Play.vue'),
    meta: {
      title: 'Play Hazari vs Bots — Hazari Score Tracker',
      description:
        'Play genuine randomized Hazari cards solo against 3 AI opponents. Arrange your own 3-3-3-4 hand with unbiased shuffling and progressive turn reveals.',
    },
  },
  {
    path: '/room',
    name: 'room',
    component: () => import('../pages/Room.vue'),
    meta: {
      title: 'Friend Rooms — Hazari Score Tracker',
      description:
        'Create a private token-based Hazari room for 2–4 real friends with live group chat and shareable invite links.',
    },
  },
  {
    path: '/room/:code',
    name: 'room-code',
    component: () => import('../pages/Room.vue'),
    meta: {
      title: 'Join Room — Hazari Score Tracker',
      description: 'Join a private Hazari friend room to chat and play together with random deals.',
    },
  },
  {
    path: '/rules',
    name: 'rules',
    component: () => import('../pages/Rules.vue'),
    meta: {
      title: 'How to Play Hazari (1000) — Rules, Rankings & Scoring',
      description:
        'Learn complete Hazari card game rules, 3-3-3-4 grouping, Troy to Indi hand rankings, 360-point scoring math, regional variations, and beginner tips.',
    },
  },
  {
    path: '/guides',
    name: 'guides',
    component: () => import('../pages/Guides.vue'),
    meta: {
      title: 'Hazari & South Asian Card Game Guides — Score1k',
      description:
        'Original Hazari strategy guides, exact 3-card probabilities, Group 4 kicker math, regional rules, Call Break & 29 tutorials, and card-night hosting tips.',
    },
  },
  {
    path: '/guides/:slug',
    name: 'guide-detail',
    component: () => import('../pages/GuideDetail.vue'),
    meta: {
      title: 'Guide — Hazari Score Tracker',
      description: 'Read original Hazari and South Asian card game strategy and rules guides.',
    },
  },
  {
    path: '/about',
    name: 'about',
    component: About,
    meta: {
      title: 'About — Hazari Score Tracker',
      description: 'Learn about Hazari Score Tracker & Play, our free casual card game app.',
    },
  },
  {
    path: '/privacy',
    name: 'privacy',
    component: Privacy,
    meta: {
      title: 'Privacy Policy — Hazari Score Tracker',
      description:
        'Privacy Policy covering local storage, temporary Friend Room processing, Google AdSense cookies, and ad personalization opt-out options.',
    },
  },
  {
    path: '/terms',
    name: 'terms',
    component: Terms,
    meta: {
      title: 'Terms of Service — Hazari Score Tracker',
      description: 'Terms of Service and recreational non-gambling disclaimer for Hazari Score Tracker & Play.',
    },
  },
  {
    path: '/contact',
    name: 'contact',
    component: Contact,
    meta: {
      title: 'Contact — Hazari Score Tracker',
      description: 'Contact the Hazari Score Tracker team for questions, bug reports, or feedback.',
    },
  },
  { path: '/:pathMatch(.*)*', redirect: '/' },
]

const router = createRouter({
  history: createWebHistory(),
  routes,
  scrollBehavior: () => ({ top: 0 }),
})

router.afterEach((to) => {
  const guide = to.name === 'guide-detail' ? getGuideBySlug(String(to.params.slug || '')) : null
  const title = guide ? `${guide.title} — Hazari Guides` : to.meta?.title || DEFAULT_TITLE
  const desc = guide ? guide.metaDescription : to.meta?.description || DEFAULT_DESC
  const canonicalUrl = `https://www.score1k.xyz${to.path === '/' ? '/' : to.path}`

  document.title = title
  const metaTag = document.querySelector('meta[name="description"]')
  if (metaTag) {
    metaTag.setAttribute('content', desc)
  }
  const canonicalTag = document.querySelector('link[rel="canonical"]')
  if (canonicalTag) {
    canonicalTag.setAttribute('href', canonicalUrl)
  }
})

export default router
