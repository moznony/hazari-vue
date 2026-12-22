<template>
  <header class="site-header">
    <div class="header-inner">
      <router-link to="/" class="brand" aria-label="Hazari Home">
        <span class="brand-mark" aria-hidden="true">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor">
            <path
              d="M12 2.5C12 2.5 5 8.6 5 13.4c0 2.7 2.1 4.6 4.5 4.6 1.2 0 2.1-.5 2.5-1.2-.2 1.7-.9 3-2.2 4.2h4.4c-1.3-1.2-2-2.5-2.2-4.2.4.7 1.3 1.2 2.5 1.2 2.4 0 4.5-1.9 4.5-4.6C19 8.6 12 2.5 12 2.5z"
            />
          </svg>
        </span>
        <span class="brand-text">
          <strong>Hazari</strong>
          <small class="brand-sub">Tracker &amp; Play</small>
        </span>
      </router-link>

      <nav class="nav-pills" aria-label="Primary Navigation">
        <router-link to="/">Tracker</router-link>
        <router-link to="/play">Play</router-link>
        <router-link to="/room" :class="{ 'is-active': isRoomRoute }">Rooms</router-link>
        <router-link to="/guides" :class="{ 'is-active': isGuidesRoute }">Guides</router-link>
      </nav>
    </div>
  </header>
</template>

<script setup>
import { computed } from 'vue'
import { useRoute } from 'vue-router'

const route = useRoute()
const isRoomRoute = computed(() => route.path.startsWith('/room'))
const isGuidesRoute = computed(() => route.path.startsWith('/guides'))
</script>

<style scoped>
.site-header {
  position: sticky;
  top: 0;
  z-index: 30;
  background: #050911;
  border-bottom: 1px solid rgba(148, 163, 184, 0.16);
  box-shadow: 0 4px 18px rgba(0, 0, 0, 0.35);
}

.header-inner {
  max-width: 960px;
  margin: 0 auto;
  padding: 10px 20px;
  min-height: 58px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 14px;
}

.brand {
  display: inline-flex;
  align-items: center;
  gap: 10px;
  text-decoration: none;
  color: var(--text);
  flex-shrink: 0;
}

.brand-mark {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 34px;
  height: 34px;
  border-radius: 10px;
  background: linear-gradient(135deg, rgba(34, 197, 94, 0.24), rgba(16, 185, 129, 0.1));
  border: 1px solid rgba(34, 197, 94, 0.38);
  color: #4ade80;
}

.brand-text {
  display: flex;
  flex-direction: column;
  line-height: 1.1;
}

.brand-text strong {
  font-size: 15px;
  font-weight: 800;
  letter-spacing: -0.02em;
}

.brand-sub {
  font-size: 10.5px;
  font-weight: 500;
  color: var(--text-subtle);
  margin-top: 2px;
}

.nav-pills {
  display: inline-flex;
  align-items: center;
  gap: 2px;
  padding: 4px;
  border-radius: 12px;
  background: rgba(255, 255, 255, 0.045);
  border: 1px solid rgba(148, 163, 184, 0.12);
}

.nav-pills a {
  padding: 6px 13px;
  border-radius: 8px;
  font-size: 13px;
  font-weight: 600;
  color: var(--text-muted);
  text-decoration: none;
  white-space: nowrap;
  transition: color 0.15s ease, background-color 0.15s ease;
}

.nav-pills a:hover {
  color: var(--text);
  background: rgba(255, 255, 255, 0.06);
}

.nav-pills a.router-link-active,
.nav-pills a.is-active {
  color: #032116;
  background: linear-gradient(135deg, #22c55e, #10b981);
}

/* Keep Tracker inactive when on sub-routes like /play, /room, /about */
.nav-pills a[href='/'].router-link-active:not(.router-link-exact-active) {
  color: var(--text-muted);
  background: transparent;
}

@media (max-width: 560px) {
  .header-inner {
    padding: 9px 12px;
    gap: 8px;
  }

  .brand-mark {
    width: 30px;
    height: 30px;
    border-radius: 8px;
  }

  .brand-text strong {
    font-size: 13.5px;
  }

  .brand-sub {
    display: none;
  }

  .nav-pills {
    padding: 3px;
    gap: 1px;
    border-radius: 10px;
  }

  .nav-pills a {
    padding: 6px 8.5px;
    font-size: 12px;
  }
}
</style>
