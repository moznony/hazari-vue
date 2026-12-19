<template>
  <div class="scoreboard">
    <!-- Winner Banner -->
    <div v-if="winner" class="winner-banner" role="status">
      <span class="winner-trophy" aria-hidden="true">🏆</span>
      <div>
        <strong>{{ winner }} reached 1,000 points!</strong>
        <p>Keep tracking or reset scores to start a rematch.</p>
      </div>
    </div>

    <!-- Leaderboard -->
    <div class="glass leaderboard-card">
      <div class="card-head">
        <h2>Leaderboard</h2>
        <button
          type="button"
          class="btn-warning-ghost reset-btn"
          @click="handleReset"
        >
          {{ confirmReset ? 'Confirm Reset?' : 'Reset Scores' }}
        </button>
      </div>

      <transition-group name="list" tag="div" class="leaderboard-list">
        <div
          v-for="(p, i) in ranked"
          :key="p.key"
          class="leaderboard-row"
          :class="{ leading: i === 0 && p.score > 0 }"
        >
          <div class="rank-name">
            <span class="rank-badge">#{{ i + 1 }}</span>
            <span class="player-name">{{ p.name }}</span>
          </div>
          <strong class="rank-score">{{ p.score }}</strong>
        </div>
      </transition-group>
    </div>

    <!-- Player Controls -->
    <div class="player-cards">
      <div v-for="(p, i) in players" :key="i" class="glass player-card">
        <div class="player-head">
          <strong class="card-name">{{ p }}</strong>
          <span class="card-score">{{ scores[i] }}</span>
        </div>

        <div class="progress-track" aria-hidden="true">
          <div
            class="progress-fill"
            :style="{ width: progressPercent(scores[i]) + '%' }"
          ></div>
        </div>

        <form class="input-row" @submit.prevent="add(i)">
          <label :for="'score-input-' + i" class="sr-only">Points for {{ p }}</label>
          <input
            :id="'score-input-' + i"
            v-model="inputs[i]"
            :name="'points_' + (i + 1)"
            type="number"
            inputmode="numeric"
            placeholder="Enter points"
          />
          <button type="submit" class="add-btn" :aria-label="'Add points for ' + p">+</button>
          <button
            type="button"
            class="sub-btn btn-danger-ghost"
            :aria-label="'Subtract points for ' + p"
            @click="subtract(i)"
          >
            −
          </button>
        </form>

        <div class="actions">
          <button
            type="button"
            class="btn-secondary history-btn"
            :class="{ active: showHistory[i] }"
            :aria-expanded="showHistory[i]"
            @click="toggleHistory(i)"
          >
            <span>History ({{ history[i].length }})</span>
            <svg
              class="chevron"
              :class="{ open: showHistory[i] }"
              width="16"
              height="16"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              stroke-width="2"
              stroke-linecap="round"
              stroke-linejoin="round"
              aria-hidden="true"
            >
              <polyline points="6 9 12 15 18 9" />
            </svg>
          </button>

          <button
            type="button"
            class="btn-secondary undo-btn"
            :disabled="!history[i].length"
            @click="undo(i)"
          >
            Undo
          </button>
        </div>

        <transition name="fade">
          <div v-if="showHistory[i]" class="history">
            <p v-if="!history[i].length" class="history-empty">
              No entries yet.
            </p>
            <div v-for="(h, idx) in history[i]" :key="idx" class="history-item">
              <span :class="h.type">
                {{ h.type === 'plus' ? '+' : '−' }}{{ h.value }}
              </span>
              <span class="history-time">{{ h.time }}</span>
            </div>
          </div>
        </transition>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, watch } from 'vue'

const props = defineProps({
  players: { type: Array, required: true },
  scores: { type: Array, required: true },
  winner: { type: String, default: null },
})

const emit = defineEmits(['add', 'reset'])

const inputs = ref(props.players.map(() => ''))
const history = ref(props.players.map(() => []))
const showHistory = ref(props.players.map(() => false))
const confirmReset = ref(false)
let resetTimer = null

const getTime = () =>
  new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })

const parsePoints = (raw) => {
  const num = Number(raw)
  if (!Number.isFinite(num) || num <= 0) return null
  return num
}

const add = (i) => {
  const val = parsePoints(inputs.value[i])
  if (val === null) return

  emit('add', i, val)
  history.value[i].unshift({ value: val, type: 'plus', time: getTime() })
  inputs.value[i] = ''
}

const subtract = (i) => {
  const val = parsePoints(inputs.value[i])
  if (val === null) return

  emit('add', i, -val)
  history.value[i].unshift({ value: val, type: 'minus', time: getTime() })
  inputs.value[i] = ''
}

const undo = (i) => {
  const last = history.value[i].shift()
  if (!last) return
  const reverse = last.type === 'plus' ? -last.value : last.value
  emit('add', i, reverse)
}

const toggleHistory = (i) => {
  showHistory.value[i] = !showHistory.value[i]
}

const handleReset = () => {
  if (!confirmReset.value) {
    confirmReset.value = true
    clearTimeout(resetTimer)
    resetTimer = setTimeout(() => {
      confirmReset.value = false
    }, 3000)
    return
  }

  clearTimeout(resetTimer)
  confirmReset.value = false
  emit('reset')
  history.value = props.players.map(() => [])
  inputs.value = props.players.map(() => '')
}

const progressPercent = (score) => {
  return Math.max(0, Math.min(100, (score / 1000) * 100))
}

const ranked = computed(() =>
  props.players
    .map((name, i) => ({ key: `${i}-${name}`, name, score: props.scores[i] ?? 0 }))
    .sort((a, b) => b.score - a.score)
)

watch(
  () => props.players,
  (newPlayers) => {
    inputs.value = newPlayers.map(() => '')
    history.value = newPlayers.map(() => [])
    showHistory.value = newPlayers.map(() => false)
    confirmReset.value = false
  }
)
</script>

<style scoped>
.scoreboard {
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.winner-banner {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 16px 18px;
  border-radius: var(--radius-lg);
  background: linear-gradient(135deg, rgba(34, 197, 94, 0.2), rgba(16, 185, 129, 0.08));
  border: 1px solid rgba(34, 197, 94, 0.35);
}

.winner-trophy {
  font-size: 26px;
}

.winner-banner strong {
  display: block;
  font-size: 15px;
  color: #bbf7d0;
}

.winner-banner p {
  font-size: 13px;
  color: #cbd5e1;
}

.leaderboard-card {
  padding: 20px;
}

.card-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  margin-bottom: 14px;
}

.card-head h2 {
  font-size: 16px;
}

.reset-btn {
  padding: 6px 12px;
  font-size: 12px;
}

.leaderboard-list {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.leaderboard-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 10px 12px;
  border-radius: var(--radius-sm);
  background: rgba(255, 255, 255, 0.035);
  border: 1px solid transparent;
}

.leaderboard-row.leading {
  background: var(--accent-soft);
  border-color: rgba(34, 197, 94, 0.25);
}

.rank-name {
  display: flex;
  align-items: center;
  gap: 10px;
  min-width: 0;
}

.rank-badge {
  font-size: 12px;
  font-weight: 700;
  color: var(--text-muted);
  min-width: 24px;
}

.leading .rank-badge {
  color: #4ade80;
}

.player-name {
  font-size: 14px;
  font-weight: 500;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.rank-score {
  font-size: 15px;
  font-variant-numeric: tabular-nums;
}

.list-move {
  transition: transform 0.25s ease;
}

.player-cards {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.player-card {
  padding: 20px;
}

.player-head {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 12px;
  margin-bottom: 10px;
}

.card-name {
  font-size: 16px;
}

.card-score {
  font-size: 22px;
  font-weight: 800;
  font-variant-numeric: tabular-nums;
  color: #4ade80;
}

.progress-track {
  height: 6px;
  border-radius: 999px;
  background: rgba(255, 255, 255, 0.07);
  overflow: hidden;
  margin-bottom: 14px;
}

.progress-fill {
  height: 100%;
  border-radius: inherit;
  background: linear-gradient(90deg, #22c55e, #4ade80);
  transition: width 0.25s ease;
}

.input-row {
  display: flex;
  gap: 8px;
}

.input-row input {
  flex: 1;
}

.add-btn,
.sub-btn {
  width: 46px;
  padding: 0;
  font-size: 20px;
  flex-shrink: 0;
}

.actions {
  display: flex;
  gap: 8px;
  margin-top: 10px;
}

.history-btn {
  flex: 1;
  justify-content: space-between;
  padding: 9px 12px;
  font-size: 13px;
}

.history-btn.active {
  border-color: rgba(34, 197, 94, 0.45);
  background: var(--accent-soft);
  color: #bbf7d0;
}

.chevron {
  transition: transform 0.2s ease;
}

.chevron.open {
  transform: rotate(180deg);
}

.undo-btn {
  padding: 9px 14px;
  font-size: 13px;
}

.history {
  margin-top: 10px;
  padding: 10px 12px;
  border-radius: var(--radius-md);
  background: rgba(2, 6, 23, 0.65);
  border: 1px solid var(--border);
  max-height: 160px;
  overflow-y: auto;
}

.history-empty {
  font-size: 13px;
  color: var(--text-subtle);
  text-align: center;
  padding: 6px 0;
}

.history-item {
  display: flex;
  justify-content: space-between;
  font-size: 13px;
  font-variant-numeric: tabular-nums;
  padding: 6px 0;
  border-bottom: 1px solid rgba(255, 255, 255, 0.05);
}

.history-item:last-child {
  border-bottom: none;
}

.plus {
  color: #4ade80;
  font-weight: 600;
}

.minus {
  color: #f87171;
  font-weight: 600;
}

.history-time {
  color: var(--text-subtle);
}

.fade-enter-active,
.fade-leave-active {
  transition: opacity 0.2s ease, transform 0.2s ease;
}

.fade-enter-from,
.fade-leave-to {
  opacity: 0;
  transform: translateY(-4px);
}
</style>
