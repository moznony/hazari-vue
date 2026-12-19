<template>
  <section class="glass score-card" aria-label="Match scoreboard">
    <div class="score-head">
      <h2>Table Standings</h2>
      <span class="deal-pill">
        Deal {{ dealNumber || 1 }} · Target {{ targetScore }}
      </span>
    </div>

    <div class="seats-grid">
      <div
        v-for="p in rankedPlayers"
        :key="p.seat"
        class="seat-row"
        :class="{
          leader: p.score > 0 && p.score === maxScore,
          viewer: p.seat === viewerSeat,
        }"
      >
        <div class="seat-top">
          <div class="seat-name-wrap">
            <span class="seat-name">{{ p.name }}</span>
            <span v-if="p.seat === viewerSeat" class="tag you">You</span>
            <span v-else-if="p.isBot" class="tag bot">Bot</span>
            <span v-else-if="!p.connected" class="tag off">Away</span>
            <span v-if="showReady && p.ready" class="tag ready">Ready</span>
          </div>
          <div class="seat-score-wrap">
            <span v-if="deltas && deltas[p.seat] > 0" class="delta">
              +{{ deltas[p.seat] }}
            </span>
            <strong class="seat-score">{{ p.score }}</strong>
          </div>
        </div>
        <div class="progress-track" aria-hidden="true">
          <div
            class="progress-fill"
            :style="{ width: Math.min(100, Math.max(0, (p.score / targetScore) * 100)) + '%' }"
          ></div>
        </div>
      </div>
    </div>
  </section>
</template>

<script setup>
import { computed } from 'vue'

const props = defineProps({
  players: { type: Array, required: true },
  targetScore: { type: Number, default: 1000 },
  dealNumber: { type: Number, default: 1 },
  viewerSeat: { type: Number, default: -1 },
  deltas: { type: Array, default: null },
  showReady: { type: Boolean, default: false },
})

const maxScore = computed(() =>
  props.players.length ? Math.max(...props.players.map((p) => p.score)) : 0
)

const rankedPlayers = computed(() =>
  props.players.slice().sort((a, b) => b.score - a.score || a.seat - b.seat)
)
</script>

<style scoped>
.score-card {
  padding: 16px 18px;
}

.score-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  margin-bottom: 12px;
}

.score-head h2 {
  font-size: 15px;
}

.deal-pill {
  font-size: 11px;
  font-weight: 600;
  color: var(--text-muted);
  background: rgba(255, 255, 255, 0.06);
  padding: 3px 9px;
  border-radius: 999px;
}

.seats-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 10px;
}

.seat-row {
  padding: 10px 12px;
  border-radius: var(--radius-sm);
  background: rgba(255, 255, 255, 0.035);
  border: 1px solid rgba(148, 163, 184, 0.1);
}

.seat-row.viewer {
  border-color: rgba(59, 130, 246, 0.35);
}

.seat-row.leader {
  background: var(--accent-soft);
  border-color: rgba(34, 197, 94, 0.3);
}

.seat-top {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 6px;
  margin-bottom: 7px;
}

.seat-name-wrap {
  display: flex;
  align-items: center;
  gap: 5px;
  min-width: 0;
}

.seat-name {
  font-size: 13px;
  font-weight: 600;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.tag {
  font-size: 10px;
  font-weight: 600;
  padding: 1px 5px;
  border-radius: 4px;
  flex-shrink: 0;
}

.tag.you {
  background: rgba(59, 130, 246, 0.22);
  color: #93c5fd;
}

.tag.bot {
  background: rgba(148, 163, 184, 0.16);
  color: #cbd5e1;
}

.tag.off {
  background: rgba(245, 158, 11, 0.2);
  color: #fcd34d;
}

.tag.ready {
  background: rgba(34, 197, 94, 0.2);
  color: #86efac;
}

.seat-score-wrap {
  display: flex;
  align-items: center;
  gap: 5px;
  flex-shrink: 0;
}

.delta {
  font-size: 11px;
  font-weight: 700;
  color: #4ade80;
}

.seat-score {
  font-size: 14px;
  font-variant-numeric: tabular-nums;
}

.progress-track {
  height: 4px;
  border-radius: 999px;
  background: rgba(255, 255, 255, 0.08);
  overflow: hidden;
}

.progress-fill {
  height: 100%;
  border-radius: inherit;
  background: linear-gradient(90deg, #22c55e, #4ade80);
  transition: width 0.3s ease;
}

@media (max-width: 520px) {
  .score-card {
    padding: 12px;
  }

  .score-head {
    margin-bottom: 8px;
  }

  .seats-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 6px;
  }

  .seat-row {
    padding: 7px 9px;
  }

  .seat-name {
    font-size: 12px;
  }

  .seat-score {
    font-size: 12.5px;
  }
}
</style>
