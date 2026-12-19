<template>
  <footer class="footer">
    <div class="footer-inner">
      <nav class="links" aria-label="Footer Navigation">
        <router-link to="/about">About</router-link>
        <router-link to="/privacy">Privacy</router-link>
        <router-link to="/terms">Terms</router-link>
        <router-link to="/contact">Contact</router-link>
      </nav>

      <p class="copy">
        © {{ year }} Hazari Score Tracker. All rights reserved.
      </p>
    </div>
  </footer>
</template>

<script setup>
const year = new Date().getFullYear()
</script>

<style scoped>
.footer {
  margin-top: auto;
  border-top: 1px solid var(--border);
  background: rgba(6, 11, 20, 0.92);
  backdrop-filter: blur(12px);
  -webkit-backdrop-filter: blur(12px);
}

.footer-inner {
  max-width: 960px;
  margin: 0 auto;
  padding: 20px;
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
}

.links {
  display: flex;
  align-items: center;
  gap: 16px;
}

.links a {
  font-size: 13px;
  color: var(--text-muted);
  text-decoration: none;
  transition: color 0.15s ease;
}

.links a:hover {
  color: var(--text);
}

.copy {
  font-size: 12px;
  color: var(--text-subtle);
}

@media (max-width: 560px) {
  .footer-inner {
    flex-direction: column;
    text-align: center;
  }
}
</style>
