<template>
  <footer class="footer">
    <div class="footer-inner">
      <div class="footer-row">
        <nav class="links" aria-label="Footer Navigation">
          <router-link to="/guides">Guides</router-link>
          <router-link to="/rules">Rules</router-link>
          <router-link to="/about">About</router-link>
          <router-link to="/privacy">Privacy</router-link>
          <router-link to="/terms">Terms</router-link>
          <router-link to="/contact">Contact</router-link>
        </nav>

        <p class="copy">
          © {{ year }} Hazari Score Tracker. All rights reserved.
        </p>
      </div>

      <p class="footer-disclaimer">
        Strictly for casual fun, relaxation, and friendly connection — helping pass time and unwind from boredom or loneliness.
        No real-money gambling, wagering, or cash prizes. Not a medical or mental-health service.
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
  padding: 18px 20px 20px;
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.footer-row {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
}

.links {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: center;
  gap: 10px 16px;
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

.footer-disclaimer {
  font-size: 11.5px;
  line-height: 1.5;
  color: var(--text-subtle);
  padding-top: 10px;
  border-top: 1px solid rgba(148, 163, 184, 0.1);
}

@media (max-width: 560px) {
  .footer-row {
    flex-direction: column;
    text-align: center;
  }

  .footer-disclaimer {
    text-align: center;
  }
}
</style>
