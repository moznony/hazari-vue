<template>
  <div class="container home-container">
    <!-- Landing / Setup -->
    <section v-if="!started" class="landing">
      <div class="hero">
        <span class="hero-pill">Free · Local Auto-Save · No Login</span>
        <h1 class="title">Hazari Score Tracker</h1>
        <p class="subtitle">
          Track rounds, rankings, and the race to 1,000 points — or jump right into a randomized card game.
        </p>

        <div class="mode-links" aria-label="Choose game mode">
          <router-link to="/play" class="mode-pill primary">Play vs 3 Bots</router-link>
          <router-link to="/room" class="mode-pill">Create / Join Room</router-link>
        </div>
      </div>

      <form class="glass setup" novalidate @submit.prevent="start">
        <div class="setup-header">
          <h2>New Game</h2>
          <span class="player-count">{{ inputs.length }} players</span>
        </div>

        <div class="player-list">
          <div v-for="(_, i) in inputs" :key="i" class="player-input">
            <label :for="'player-name-' + i" class="sr-only">Player {{ i + 1 }} name</label>
            <input
              :id="'player-name-' + i"
              v-model="inputs[i]"
              :name="'player_' + (i + 1)"
              type="text"
              autocomplete="off"
              maxlength="32"
              :placeholder="'Player ' + (i + 1)"
            />
            <button
              type="button"
              class="remove btn-danger-ghost"
              :disabled="inputs.length <= 2"
              :aria-label="'Remove player ' + (i + 1)"
              @click="removePlayer(i)"
            >
              ×
            </button>
          </div>
        </div>

        <p v-if="errorMsg" class="form-error" role="alert">{{ errorMsg }}</p>

        <div class="setup-actions">
          <button type="button" class="btn-secondary btn-block" @click="addPlayer">
            + Add Player
          </button>
          <button type="submit" class="btn-block">
            Start Game
          </button>
        </div>
      </form>

      <DisclaimerBanner compact class="home-disclaimer" />

      <!-- Below-the-fold Editorial Guide & Quick FAQ (adds real value for new players & search/AdSense reviewers) -->
      <article class="glass home-guide">
        <h2>What Is Hazari (1000)?</h2>
        <p>
          <strong>Hazari</strong> is a popular South Asian card game where players arrange 13
          random cards into four groups (<strong>3-3-3-4</strong>) and compete across rounds to
          reach <strong>1,000 points</strong> first. Every deal uses a standard 52-card deck worth
          <strong>360 total points</strong> (A, K, Q, J, 10 = 10 pts; 2–9 = 5 pts).
        </p>

        <div class="guide-grid">
          <div class="guide-item">
            <h3>Score Tracker</h3>
            <p>Playing with physical cards? Add 2+ players above and save scores locally with live rankings and undo history.</p>
          </div>
          <div class="guide-item">
            <h3>Solo vs Bots</h3>
            <p>No friends online? Practice genuine manual card arranging against 3 randomized AI opponents with zero hints.</p>
          </div>
          <div class="guide-item">
            <h3>Friend Rooms</h3>
            <p>Create a private 6-character token room for 2–4 real friends (no bots) with live group chat and shareable links.</p>
          </div>
        </div>

        <div class="guide-footer">
          <router-link to="/rules" class="rules-link">Read the Full Hazari Rules →</router-link>
          <span class="guide-dot" aria-hidden="true">·</span>
          <router-link to="/guides" class="rules-link">Browse All 12 Strategy &amp; Game Guides →</router-link>
        </div>
      </article>

      <EzoicAd :id="105" />
    </section>

    <!-- Active Game -->
    <section v-else class="game-view">
      <div class="game-header">
        <div>
          <h1 class="game-title">Live Scoreboard</h1>
          <p class="game-sub">First player to 1,000 points wins.</p>
        </div>
        <button type="button" class="btn-danger-ghost compact-btn" @click="newGame">
          New Game
        </button>
      </div>

      <ScoreBoard
        :players="players"
        :scores="scores"
        :winner="winner"
        @add="addScore"
        @reset="resetGame"
      />
    </section>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import { useRoute } from 'vue-router'
import { useGame } from '../composables/useGame'
import ScoreBoard from '../components/ScoreBoard.vue'
import DisclaimerBanner from '../components/DisclaimerBanner.vue'
import EzoicAd from '../components/EzoicAd.vue'

const {
  players,
  scores,
  winner,
  setPlayers,
  addScore,
  loadGame,
  resetGame,
} = useGame()

const route = useRoute()

const inputs = ref(['', ''])
const started = ref(false)
const errorMsg = ref('')

const addPlayer = () => {
  errorMsg.value = ''
  inputs.value.push('')
}

const removePlayer = (i) => {
  errorMsg.value = ''
  if (inputs.value.length > 2) {
    inputs.value.splice(i, 1)
  }
}

const start = () => {
  errorMsg.value = ''
  const cleaned = inputs.value
    .map((name) => name.trim())
    .filter((name) => name !== '')

  if (cleaned.length < 2) {
    errorMsg.value = 'Enter at least 2 player names to start a game.'
    return
  }

  setPlayers(cleaned)
  started.value = true
}

onMounted(() => {
  loadGame()

  if (typeof route.query.players === 'string') {
    const list = route.query.players
      .split(',')
      .map((name) => name.trim())
      .filter((name) => name !== '')

    if (list.length >= 2) {
      setPlayers(list)
      started.value = true
      return
    }
  }

  if (players.value.length >= 2) {
    started.value = true
  }
})

const newGame = () => {
  players.value = []
  scores.value = []
  winner.value = null
  inputs.value = ['', '']
  errorMsg.value = ''
  started.value = false
  localStorage.removeItem('hazari')
}
</script>

<style scoped>
.home-container {
  display: flex;
  flex-direction: column;
  justify-content: center;
  flex: 1;
}

.landing {
  width: 100%;
}

.hero {
  text-align: center;
  margin-bottom: 28px;
}

.hero-pill {
  display: inline-block;
  padding: 5px 12px;
  border-radius: 999px;
  background: var(--accent-soft);
  border: 1px solid rgba(34, 197, 94, 0.28);
  color: #4ade80;
  font-size: 12px;
  font-weight: 600;
  letter-spacing: 0.02em;
  margin-bottom: 14px;
}

.title {
  font-size: 34px;
  font-weight: 800;
  letter-spacing: -0.03em;
  line-height: 1.15;
  margin-bottom: 10px;
}

.subtitle {
  color: var(--text-muted);
  font-size: 15px;
  max-width: 390px;
  margin: 0 auto;
  line-height: 1.55;
}

.mode-links {
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  gap: 8px;
  margin-top: 16px;
}

.mode-pill {
  font-size: 13px;
  font-weight: 600;
  padding: 7px 14px;
  border-radius: 999px;
  text-decoration: none;
  color: var(--text);
  background: rgba(255, 255, 255, 0.06);
  border: 1px solid var(--border);
  transition: transform 0.15s ease, background-color 0.15s ease;
}

.mode-pill.primary {
  color: #4ade80;
  background: var(--accent-soft);
  border-color: rgba(34, 197, 94, 0.35);
}

.mode-pill:hover {
  transform: translateY(-1px);
  background: rgba(255, 255, 255, 0.11);
}

.mode-pill.primary:hover {
  background: rgba(34, 197, 94, 0.22);
}

.home-disclaimer {
  margin-top: 16px;
}

.home-guide {
  margin-top: 20px;
  text-align: left;
  padding: 20px;
}

.home-guide h2 {
  font-size: 17px;
  margin-bottom: 8px;
}

.home-guide > p {
  font-size: 13.5px;
  line-height: 1.65;
  color: #cbd5e1;
  margin-bottom: 14px;
}

.guide-grid {
  display: grid;
  grid-template-columns: 1fr;
  gap: 10px;
}

.guide-item {
  padding: 12px 14px;
  border-radius: var(--radius-md);
  background: rgba(255, 255, 255, 0.035);
  border: 1px solid var(--border);
}

.guide-item h3 {
  font-size: 13.5px;
  margin-bottom: 3px;
  color: #4ade80;
}

.guide-item p {
  font-size: 12.5px;
  line-height: 1.5;
  color: var(--text-muted);
}

.guide-footer {
  margin-top: 14px;
  padding-top: 12px;
  border-top: 1px solid var(--border);
  text-align: center;
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  align-items: center;
  gap: 8px;
}

.guide-dot {
  color: var(--text-subtle);
}

.rules-link {
  font-size: 13px;
  font-weight: 600;
  color: #4ade80;
  text-decoration: none;
}

.rules-link:hover {
  text-decoration: underline;
}

.setup-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 16px;
}

.setup-header h2 {
  font-size: 18px;
}

.player-count {
  font-size: 12px;
  font-weight: 600;
  color: var(--text-muted);
  background: rgba(255, 255, 255, 0.06);
  padding: 4px 10px;
  border-radius: 999px;
}

.player-list {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.player-input {
  display: flex;
  align-items: center;
  gap: 8px;
}

.player-input input {
  flex: 1;
}

.remove {
  flex-shrink: 0;
  width: 44px;
  height: 44px;
  padding: 0;
  font-size: 20px;
  line-height: 1;
}

.setup-actions {
  display: flex;
  flex-direction: column;
  gap: 10px;
  margin-top: 18px;
}

.game-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  margin-bottom: 16px;
}

.game-title {
  font-size: 22px;
}

.game-sub {
  font-size: 13px;
  color: var(--text-muted);
}

.compact-btn {
  padding: 8px 14px;
  font-size: 13px;
  flex-shrink: 0;
}

@media (max-width: 480px) {
  .title {
    font-size: 28px;
  }
}
</style>
