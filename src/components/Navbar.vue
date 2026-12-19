<template>
  <header class="nav">
    <div class="nav-inner">
      <router-link to="/" class="brand" aria-label="Hazari Tracker Home">
        <span class="brand-badge" aria-hidden="true">🃏</span>
        <span class="brand-name">Hazari Tracker</span>
      </router-link>

      <nav class="links" aria-label="Primary Navigation">
        <router-link to="/">Home</router-link>
        <router-link to="/about">About</router-link>
        <router-link to="/privacy">Privacy</router-link>
        <router-link to="/terms">Terms</router-link>
        <router-link to="/contact">Contact</router-link>
      </nav>
    </div>
  </header>
</template>

<style scoped>
.nav {
  position: sticky;
  top: 0;
  z-index: 20;
  backdrop-filter: blur(14px);
  -webkit-backdrop-filter: blur(14px);
  background: rgba(6, 11, 20, 0.78);
  border-bottom: 1px solid var(--border);
}

.nav-inner {
  max-width: 960px;
  margin: 0 auto;
  padding: 14px 20px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
}

.brand {
  display: inline-flex;
  align-items: center;
  gap: 10px;
  text-decoration: none;
  color: var(--text);
  font-weight: 700;
  font-size: 15px;
  letter-spacing: -0.01em;
  flex-shrink: 0;
}

.brand-badge {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 30px;
  height: 30px;
  border-radius: 8px;
  background: var(--accent-soft);
  border: 1px solid rgba(34, 197, 94, 0.28);
  font-size: 16px;
}

.links {
  display: flex;
  align-items: center;
  gap: 4px;
  flex-wrap: wrap;
  justify-content: flex-end;
}

.links a {
  padding: 6px 10px;
  border-radius: 8px;
  font-size: 13px;
  font-weight: 500;
  color: var(--text-muted);
  text-decoration: none;
  transition: color 0.15s ease, background-color 0.15s ease;
}

.links a:hover {
  color: var(--text);
  background: rgba(255, 255, 255, 0.06);
}

.links a.router-link-exact-active {
  color: #4ade80;
  background: var(--accent-soft);
}

@media (max-width: 560px) {
  .brand-name {
    display: none;
  }

  .nav-inner {
    padding: 12px 14px;
    gap: 8px;
  }

  .links a {
    padding: 6px 8px;
    font-size: 12px;
  }
}
</style>
