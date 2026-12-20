<template>
  <div class="container container-wide">
    <div class="page-header">
      <h1>About Hazari Score Tracker</h1>
      <p>Score tracking, randomized solo play, and private friend rooms for card nights.</p>
    </div>

    <div class="glass legal-card">
      <p class="lead">
        Hazari Score Tracker keeps things calm, simple, and social. Track physical card games,
        unwind with a solo match against AI bots, or open a token-based room to play with friends.
      </p>

      <h2>What It Includes</h2>
      <ul>
        <li><strong>Score Tracker (/):</strong> Instant setup for 2+ players with local auto-save, live rankings, and undo history.</li>
        <li><strong>Solo Play (/play):</strong> Play classic 4-player 52-card Hazari against 3 AI bots using unbiased <code>crypto</code> shuffling.</li>
        <li><strong>Friend Rooms (/room):</strong> Create a 6-character token room with group chat for 2–4 real friends — no bots.</li>
        <li><strong>Private by Design:</strong> Score tracker and solo matches stay strictly in your browser's local storage.</li>
      </ul>

      <h2>Strict Recreational Disclaimer</h2>
      <p>
        This app is created strictly for casual entertainment, relaxation, passing time, and
        friendly connection — to help unwind from boredom, everyday stress, and loneliness.
        <strong>There is no real-money gambling, betting, wagering, or cash prizes of any kind.</strong>
        This platform is not a medical, psychological, or mental-health treatment service.
      </p>

      <div class="cta-row">
        <router-link to="/play" class="cta-link">Play vs 3 Bots</router-link>
        <router-link to="/room" class="cta-secondary">Create Friend Room</router-link>
        <router-link to="/rules" class="cta-secondary">Rules Guide</router-link>
        <router-link to="/" class="cta-secondary">Score Tracker</router-link>
      </div>
    </div>

    <EzoicAd :id="105" />
  </div>
</template>

<script setup>
import EzoicAd from '../components/EzoicAd.vue'
</script>

<style scoped>
.cta-row {
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
  margin-top: 24px;
}

.cta-link,
.cta-secondary {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  padding: 10px 18px;
  border-radius: var(--radius-md);
  font-size: 14px;
  font-weight: 600;
  text-decoration: none;
  transition: transform 0.15s ease, opacity 0.2s ease, background-color 0.2s ease;
}

.cta-link {
  background: linear-gradient(135deg, #22c55e, #10b981);
  color: #032116;
}

.cta-secondary {
  background: rgba(255, 255, 255, 0.06);
  border: 1px solid var(--border);
  color: var(--text);
}

.cta-link:hover,
.cta-secondary:hover {
  transform: translateY(-1px);
}
</style>
