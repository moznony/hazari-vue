<template>
  <div class="table-wrap">
    <MatchScoreCard
      :players="view.players"
      :target-score="view.targetScore"
      :deal-number="view.dealNumber"
      :viewer-seat="view.viewerSeat"
      :deltas="revealDone ? view.lastDeal?.roundPoints : null"
      :show-ready="view.phase === 'arranging' && !isSolo"
    />

    <!-- Sudden Death Banner -->
    <div v-if="view.isSuddenDeath && view.phase !== 'game_over'" class="sudden-banner" role="status">
      <strong>Sudden Death!</strong> Multiple players are tied past {{ view.targetScore }} points. One extra deal decides the winner.
    </div>

    <!-- ARRANGING PHASE -->
    <section v-if="view.phase === 'arranging'" class="arrange-section">
      <div class="toolbar">
        <div class="toolbar-left">
          <h2>Arrange Your 13 Cards</h2>
          <button
            type="button"
            class="legend-toggle btn-secondary"
            :aria-expanded="showLegend"
            @click="showLegend = !showLegend"
          >
            {{ showLegend ? 'Hide Rules' : 'Rules' }}
          </button>
        </div>

        <div v-if="!isSubmitted" class="toolbar-actions">
          <button type="button" class="btn-secondary compact" @click="resetToTray">
            Clear All
          </button>
        </div>
      </div>

      <div v-if="showLegend" class="glass legend-box">
        <p><strong>Strongest → Weakest:</strong> Troy (3 of a kind) &gt; Colour Run &gt; Run &gt; Colour (Flush) &gt; Pair &gt; Indi (High Card).</p>
        <p><strong>Run Order:</strong> <code>A-K-Q &gt; A-2-3 &gt; K-Q-J &gt; ... &gt; 4-3-2</code> (no wrap-around like K-A-2).</p>
        <p><strong>Points:</strong> A, K, Q, J, 10 = <strong>10 pts</strong> · 2–9 = <strong>5 pts</strong> · <strong>360 pts</strong> per deal. Group 4 plays its best 3 cards for the trick, and all 4 cards count for points.</p>
      </div>

      <!-- Locked waiting view (multiplayer) -->
      <div v-if="isSubmitted" class="glass waiting-card">
        <h3>Hand Locked In</h3>
        <p>Waiting for the remaining players to arrange their cards...</p>
        <div class="waiting-seats">
          <span
            v-for="p in view.players"
            :key="p.seat"
            class="wait-chip"
            :class="{ done: p.ready }"
          >
            {{ p.name }}: {{ p.ready ? 'Ready' : 'Sorting...' }}
          </span>
        </div>
      </div>

      <!-- 4 Group Slots (Genuine manual play: no smart sort, no auto hints) -->
      <template v-else>
        <p class="tap-hint">
          {{
            selectedCard
              ? `Selected ${selectedCard.card.label}${suitSymbols[selectedCard.card.suit]} — click a group slot, another card to swap, or the tray to return.`
              : 'Drag and drop cards (on PC) or click a card then click a group/card to move or swap.'
          }}
        </p>

        <div class="groups-grid">
          <div
            v-for="gIdx in 4"
            :key="gIdx"
            class="glass group-slot"
            :class="{
              targetable: canDropInto(gIdx - 1),
              'drag-over': dragOverZone === gIdx - 1,
            }"
            @click="onSlotBackgroundClick(gIdx - 1)"
            @dragover.prevent="onDragOverZone(gIdx - 1)"
            @dragleave="onDragLeaveZone(gIdx - 1)"
            @drop.prevent="onDropInGroup(gIdx - 1)"
          >
            <div class="group-head">
              <div>
                <strong class="group-title">
                  G{{ gIdx }}
                  <span class="group-role">
                    {{ gIdx === 1 ? 'Strongest' : gIdx === 4 ? 'Weakest' : '' }}
                  </span>
                </strong>
                <span class="group-count">
                  {{ groups[gIdx - 1].length }}/{{ GROUP_SIZES[gIdx - 1] }}
                </span>
              </div>

              <span class="pts-pill">{{ groupPoints(gIdx - 1) }} pts</span>
            </div>

            <div class="slot-cards">
              <PlayingCard
                v-for="card in groups[gIdx - 1]"
                :key="card.id"
                :card="card"
                :selected="selectedCard?.card.id === card.id"
                :dragging="dragState?.card.id === card.id"
                @select="onCardClick(card, gIdx - 1)"
                @drag-start="onDragStart(card, gIdx - 1)"
                @drag-end="onDragEnd"
                @drop-on="onDropOnCard(card, gIdx - 1)"
              />
              <button
                v-for="emptyIdx in Math.max(0, GROUP_SIZES[gIdx - 1] - groups[gIdx - 1].length)"
                :key="'empty-' + emptyIdx"
                type="button"
                class="empty-slot"
                :aria-label="'Place card in Group ' + gIdx"
                @click.stop="onEmptySlotClick(gIdx - 1)"
                @dragover.prevent="onDragOverZone(gIdx - 1)"
                @drop.prevent.stop="onDropInGroup(gIdx - 1)"
              >
                +
              </button>
            </div>
          </div>
        </div>

        <!-- Unassigned Tray -->
        <div
          class="glass tray-box"
          :class="{ 'drag-over': dragOverZone === -1 }"
          @click="onTrayBackgroundClick"
          @dragover.prevent="onDragOverZone(-1)"
          @dragleave="onDragLeaveZone(-1)"
          @drop.prevent="onDropInTray"
        >
          <div class="tray-head">
            <h3>Your Dealt Cards ({{ tray.length }} unassigned)</h3>
            <span class="tray-tip">Drag or click a card to arrange</span>
          </div>
          <div v-if="tray.length" class="tray-cards">
            <PlayingCard
              v-for="card in tray"
              :key="card.id"
              :card="card"
              :selected="selectedCard?.card.id === card.id"
              :dragging="dragState?.card.id === card.id"
              @select="onCardClick(card, -1)"
              @drag-start="onDragStart(card, -1)"
              @drag-end="onDragEnd"
              @drop-on="onDropOnCard(card, -1)"
            />
          </div>
          <p v-else class="tray-empty">
            All 13 cards placed. Click or drag any card back here if you want to rearrange.
          </p>
        </div>

        <!-- Honest error only after player attempts to lock in (no arranging hints!) -->
        <p v-if="localError || submitError" class="form-error" role="alert">
          {{ localError || submitError }}
        </p>

        <button
          type="button"
          class="btn-block submit-btn"
          :disabled="tray.length > 0 || submitting"
          @click="handleSubmit"
        >
          {{
            submitting
              ? 'Locking in...'
              : tray.length > 0
                ? `Place ${tray.length} more card${tray.length === 1 ? '' : 's'} to lock in`
                : 'Lock In & Reveal Tricks'
          }}
        </button>
      </template>
    </section>

    <!-- REVEALING & SUMMARY PHASE -->
    <section v-else-if="view.phase === 'revealing' && view.lastDeal" class="reveal-section">
      <div class="reveal-head">
        <div>
          <h2>Deal {{ view.lastDeal.dealNumber }} Results</h2>
          <p class="reveal-sub">
            {{
              revealDone
                ? `All 4 tricks resolved · ${view.lastDeal.totalPoints} total points distributed.`
                : `Revealing Trick ${visibleTricks} of 4...`
            }}
          </p>
        </div>

        <div v-if="!revealDone" class="reveal-controls">
          <button type="button" class="btn-secondary compact" @click="advanceTrick">
            Next
          </button>
          <button type="button" class="btn-secondary compact" @click="skipReveal">
            Skip All
          </button>
        </div>
      </div>

      <div class="tricks-list">
        <article
          v-for="trick in view.lastDeal.tricks.slice(0, visibleTricks)"
          :key="trick.round"
          class="glass trick-card"
        >
          <div class="trick-head">
            <div class="trick-title-wrap">
              <h3>Trick {{ trick.round + 1 }}</h3>
              <span v-if="trick.isTie" class="tie-badge">TIE — Split</span>
            </div>
            <span class="pts-pill">{{ trick.trickPoints }} pts</span>
          </div>

          <div class="trick-seats">
            <div
              v-for="seatIdx in 4"
              :key="seatIdx"
              class="trick-seat"
              :class="{ winner: trick.winnerSeats.includes(seatIdx - 1) }"
            >
              <div class="trick-seat-top">
                <span class="trick-player">{{ view.players[seatIdx - 1].name }}</span>
                <span v-if="trick.pointsAwarded[seatIdx - 1] > 0" class="won-pts">
                  +{{ trick.pointsAwarded[seatIdx - 1] }}
                </span>
              </div>
              <div class="trick-cards">
                <PlayingCard
                  v-for="card in trick.cardsBySeat[seatIdx - 1]"
                  :key="card.id"
                  :card="card"
                  :small="true"
                  :interactive="false"
                  :highlight="
                    trick.round === 3 &&
                    trick.evaluations[seatIdx - 1].activeCardIds.includes(card.id)
                  "
                  :muted="
                    trick.round === 3 &&
                    !trick.evaluations[seatIdx - 1].activeCardIds.includes(card.id)
                  "
                />
              </div>
              <span class="trick-eval">
                {{ trick.evaluations[seatIdx - 1].name }} · {{ trick.evaluations[seatIdx - 1].detail }}
              </span>
            </div>
          </div>
        </article>
      </div>

      <!-- Round Summary CTA -->
      <div v-if="revealDone" class="glass summary-box">
        <div class="summary-grid">
          <div v-for="p in view.players" :key="p.seat" class="summary-item">
            <span>{{ p.name }}</span>
            <strong class="summary-delta">+{{ view.lastDeal.roundPoints[p.seat] }} pts</strong>
          </div>
        </div>
        <p class="summary-check">
          Deal total check: <strong>{{ view.lastDeal.totalPoints }} / 360 pts</strong>
        </p>

        <button
          v-if="canAdvanceDeal"
          type="button"
          class="btn-block"
          @click="$emit('next-deal')"
        >
          {{
            view.winnerSeat !== null
              ? 'View Final Winner'
              : view.isSuddenDeath
                ? 'Deal Sudden Death Round'
                : 'Deal Next Round'
          }}
        </button>
        <p v-else class="host-wait">Waiting for the room host to deal the next round...</p>
      </div>
    </section>

    <!-- GAME OVER PHASE -->
    <section v-else-if="view.phase === 'game_over'" class="glass gameover-card">
      <span class="trophy" aria-hidden="true">🏆</span>
      <h2>{{ winnerName }} Wins!</h2>
      <p>
        Reached {{ winnerScore }} points (target {{ view.targetScore }}) across
        {{ view.dealNumber }} deal{{ view.dealNumber === 1 ? '' : 's' }}.
      </p>

      <div class="final-actions">
        <button v-if="canAdvanceDeal" type="button" @click="$emit('rematch')">
          Play Again
        </button>
        <button type="button" class="btn-secondary" @click="$emit('leave')">
          {{ isSolo ? 'Change Name' : 'Back to Rooms' }}
        </button>
      </div>
    </section>
  </div>
</template>

<script setup>
import { ref, computed, watch, onBeforeUnmount } from 'vue'
import PlayingCard from './PlayingCard.vue'
import MatchScoreCard from './MatchScoreCard.vue'
import { SUIT_SYMBOLS } from '../game/deck.js'
import { GROUP_SIZES, validateArrangement } from '../game/rules.js'

const props = defineProps({
  view: { type: Object, required: true },
  isSolo: { type: Boolean, default: true },
  canAdvanceDeal: { type: Boolean, default: true },
  submitting: { type: Boolean, default: false },
  submitError: { type: String, default: '' },
})

const emit = defineEmits(['submit-hand', 'next-deal', 'rematch', 'leave'])

const suitSymbols = SUIT_SYMBOLS
const showLegend = ref(false)
const tray = ref([])
const groups = ref([[], [], [], []])
const selectedCard = ref(null) // { card, source: -1 | 0..3 }
const dragState = ref(null) // { card, source: -1 | 0..3 }
const dragOverZone = ref(null) // null | -1 | 0..3
const localError = ref('')

const visibleTricks = ref(0)
let revealTimer = null

const isSubmitted = computed(() => {
  const me = props.view.players[props.view.viewerSeat]
  return Boolean(me?.ready)
})

const revealDone = computed(() => {
  if (props.view.phase !== 'revealing' || !props.view.lastDeal) return false
  return visibleTricks.value >= props.view.lastDeal.tricks.length
})

const winnerName = computed(() =>
  props.view.winnerSeat !== null ? props.view.players[props.view.winnerSeat]?.name || '' : ''
)

const winnerScore = computed(() =>
  props.view.winnerSeat !== null ? props.view.players[props.view.winnerSeat]?.score || 0 : 0
)

const clearRevealTimer = () => {
  if (revealTimer) {
    clearTimeout(revealTimer)
    revealTimer = null
  }
}

const scheduleNextTrick = () => {
  clearRevealTimer()
  if (props.view.phase !== 'revealing' || !props.view.lastDeal) return
  if (visibleTricks.value >= 4) return
  revealTimer = setTimeout(() => {
    visibleTricks.value += 1
    scheduleNextTrick()
  }, 1100)
}

const advanceTrick = () => {
  clearRevealTimer()
  if (visibleTricks.value < 4) {
    visibleTricks.value += 1
    scheduleNextTrick()
  }
}

const skipReveal = () => {
  clearRevealTimer()
  visibleTricks.value = 4
}

// Re-initialize tray in genuine dealt order when a new deal arrives
watch(
  () => `${props.view.dealNumber}-${props.view.phase}-${props.view.myHand.map((c) => c.id).join(',')}`,
  () => {
    selectedCard.value = null
    dragState.value = null
    dragOverZone.value = null
    localError.value = ''
    if (props.view.phase === 'arranging') {
      clearRevealTimer()
      visibleTricks.value = 0
      if (props.view.myArrangement) {
        groups.value = props.view.myArrangement.map((g) => g.slice())
        tray.value = []
      } else {
        tray.value = props.view.myHand.slice()
        groups.value = [[], [], [], []]
      }
    } else if (props.view.phase === 'revealing') {
      visibleTricks.value = 1
      scheduleNextTrick()
    } else {
      clearRevealTimer()
    }
  },
  { immediate: true }
)

onBeforeUnmount(() => {
  clearRevealTimer()
})

const groupPoints = (gIdx) =>
  groups.value[gIdx].reduce((sum, card) => sum + card.points, 0)

const canDropInto = (gIdx) => {
  const active = dragState.value || selectedCard.value
  if (!active) return false
  if (active.source === gIdx) return false
  return groups.value[gIdx].length < GROUP_SIZES[gIdx]
}

const getList = (source) => (source === -1 ? tray.value : groups.value[source])

const removeFromSource = (source, cardId) => {
  const list = getList(source)
  const idx = list.findIndex((c) => c.id === cardId)
  if (idx !== -1) list.splice(idx, 1)
}

const swapItems = (a, b) => {
  localError.value = ''
  if (a.card.id === b.card.id) return
  const listA = getList(a.source)
  const listB = getList(b.source)
  const idxA = listA.findIndex((c) => c.id === a.card.id)
  const idxB = listB.findIndex((c) => c.id === b.card.id)
  if (idxA !== -1 && idxB !== -1) {
    listA.splice(idxA, 1, b.card)
    listB.splice(idxB, 1, a.card)
  }
}

const moveToZone = (item, targetZone) => {
  localError.value = ''
  if (!item || item.source === targetZone) return
  if (targetZone !== -1 && groups.value[targetZone].length >= GROUP_SIZES[targetZone]) return
  removeFromSource(item.source, item.card.id)
  if (targetZone === -1) {
    tray.value.push(item.card)
  } else {
    groups.value[targetZone].push(item.card)
  }
}

// Click-to-select & swap
const onCardClick = (card, source) => {
  localError.value = ''
  if (!selectedCard.value) {
    selectedCard.value = { card, source }
    return
  }
  if (selectedCard.value.card.id === card.id) {
    selectedCard.value = null
    return
  }
  swapItems(selectedCard.value, { card, source })
  selectedCard.value = null
}

const onEmptySlotClick = (gIdx) => {
  if (selectedCard.value) {
    moveToZone(selectedCard.value, gIdx)
    selectedCard.value = null
  }
}

const onSlotBackgroundClick = (gIdx) => {
  if (selectedCard.value && canDropInto(gIdx)) {
    moveToZone(selectedCard.value, gIdx)
    selectedCard.value = null
  }
}

const onTrayBackgroundClick = () => {
  if (selectedCard.value && selectedCard.value.source !== -1) {
    moveToZone(selectedCard.value, -1)
    selectedCard.value = null
  }
}

// PC Drag & Drop
const onDragStart = (card, source) => {
  selectedCard.value = null
  dragState.value = { card, source }
}

const onDragEnd = () => {
  dragState.value = null
  dragOverZone.value = null
}

const onDragOverZone = (zone) => {
  if (!dragState.value) return
  if (zone === -1 || dragState.value.source === zone || groups.value[zone].length < GROUP_SIZES[zone]) {
    dragOverZone.value = zone
  }
}

const onDragLeaveZone = (zone) => {
  if (dragOverZone.value === zone) {
    dragOverZone.value = null
  }
}

const onDropInGroup = (gIdx) => {
  if (dragState.value) {
    moveToZone(dragState.value, gIdx)
  }
  dragState.value = null
  dragOverZone.value = null
}

const onDropInTray = () => {
  if (dragState.value && dragState.value.source !== -1) {
    moveToZone(dragState.value, -1)
  }
  dragState.value = null
  dragOverZone.value = null
}

const onDropOnCard = (targetCard, targetSource) => {
  if (dragState.value) {
    swapItems(dragState.value, { card: targetCard, source: targetSource })
  }
  dragState.value = null
  dragOverZone.value = null
}

const resetToTray = () => {
  localError.value = ''
  tray.value = props.view.myHand.slice()
  groups.value = [[], [], [], []]
  selectedCard.value = null
  dragState.value = null
}

const handleSubmit = () => {
  localError.value = ''
  const check = validateArrangement(groups.value, props.view.myHand)
  if (!check.valid) {
    localError.value =
      'Invalid order — in Hazari, groups must be ordered from Strongest (G1) to Weakest (G4).'
    return
  }
  emit('submit-hand', groups.value.map((g) => g.slice()))
}
</script>

<style scoped>
.table-wrap {
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.sudden-banner {
  padding: 12px 16px;
  border-radius: var(--radius-md);
  background: rgba(245, 158, 11, 0.16);
  border: 1px solid rgba(245, 158, 11, 0.35);
  color: #fde68a;
  font-size: 13px;
  text-align: center;
}

.toolbar,
.reveal-head {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
}

.toolbar-left {
  display: flex;
  align-items: center;
  gap: 10px;
}

.toolbar h2,
.reveal-head h2 {
  font-size: 18px;
}

.reveal-sub {
  font-size: 13px;
  color: var(--text-muted);
}

.toolbar-actions,
.reveal-controls {
  display: flex;
  gap: 8px;
}

.compact,
.legend-toggle {
  padding: 7px 12px;
  font-size: 12px;
}

.legend-box {
  margin-top: 10px;
  padding: 14px 16px;
  font-size: 13px;
  color: #cbd5e1;
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.legend-box code {
  color: #86efac;
  background: rgba(34, 197, 94, 0.12);
  padding: 1px 6px;
  border-radius: 5px;
  font-size: 12px;
}

.tap-hint {
  margin: 10px 0 12px;
  font-size: 13px;
  color: var(--text-muted);
}

.groups-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 12px;
}

.group-slot {
  padding: 14px;
  border-radius: 16px;
  transition: border-color 0.18s ease, box-shadow 0.18s ease, background-color 0.18s ease;
}

.group-slot.targetable {
  border-color: rgba(34, 197, 94, 0.45);
  box-shadow: 0 0 0 2px rgba(34, 197, 94, 0.12);
  cursor: pointer;
}

.group-slot.drag-over,
.tray-box.drag-over {
  border-color: #22c55e;
  box-shadow: 0 0 0 3px rgba(34, 197, 94, 0.24);
  background: rgba(34, 197, 94, 0.06);
}

.group-head {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 6px;
  margin-bottom: 10px;
}

.group-title {
  font-size: 14px;
  margin-right: 6px;
}

.group-role {
  font-size: 11px;
  font-weight: 500;
  color: var(--text-muted);
  margin-left: 4px;
}

.group-count {
  font-size: 11px;
  color: var(--text-subtle);
}

.pts-pill {
  font-size: 11px;
  font-weight: 600;
  color: #cbd5e1;
  background: rgba(255, 255, 255, 0.08);
  padding: 2px 7px;
  border-radius: 999px;
}

.slot-cards {
  display: flex;
  flex-wrap: wrap;
  gap: 7px;
  min-height: 82px;
  align-items: center;
}

.empty-slot {
  width: 58px;
  height: 82px;
  padding: 0;
  border-radius: 10px;
  background: rgba(255, 255, 255, 0.03);
  border: 1.5px dashed rgba(148, 163, 184, 0.28);
  color: var(--text-subtle);
  font-size: 20px;
  font-weight: 500;
}

.empty-slot:hover:not(:disabled) {
  background: rgba(34, 197, 94, 0.08);
  border-color: rgba(34, 197, 94, 0.5);
  color: #86efac;
  box-shadow: none;
  transform: none;
}

.tray-box {
  margin-top: 12px;
  padding: 16px;
  transition: border-color 0.18s ease, box-shadow 0.18s ease, background-color 0.18s ease;
}

.tray-head {
  display: flex;
  flex-wrap: wrap;
  justify-content: space-between;
  gap: 6px;
  margin-bottom: 12px;
}

.tray-head h3 {
  font-size: 14px;
}

.tray-tip {
  font-size: 12px;
  color: var(--text-subtle);
}

.tray-cards {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  justify-content: center;
}

.tray-empty {
  text-align: center;
  font-size: 13px;
  color: var(--text-subtle);
  padding: 10px 0;
}

.submit-btn {
  margin-top: 14px;
}

.waiting-card {
  margin-top: 12px;
  text-align: center;
}

.waiting-card h3 {
  margin-bottom: 6px;
}

.waiting-card p {
  font-size: 14px;
  color: var(--text-muted);
  margin-bottom: 14px;
}

.waiting-seats {
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  gap: 8px;
}

.wait-chip {
  font-size: 12px;
  padding: 5px 10px;
  border-radius: 999px;
  background: rgba(255, 255, 255, 0.06);
  color: var(--text-muted);
}

.wait-chip.done {
  background: var(--accent-soft);
  color: #86efac;
}

.tricks-list {
  display: flex;
  flex-direction: column;
  gap: 12px;
  margin-top: 12px;
}

.trick-card {
  padding: 16px;
}

.trick-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 12px;
}

.trick-title-wrap {
  display: flex;
  align-items: center;
  gap: 8px;
}

.trick-title-wrap h3 {
  font-size: 15px;
}

.tie-badge {
  font-size: 11px;
  font-weight: 700;
  color: #fde68a;
  background: rgba(245, 158, 11, 0.2);
  border: 1px solid rgba(245, 158, 11, 0.35);
  padding: 2px 8px;
  border-radius: 999px;
}

.trick-seats {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 10px;
}

.trick-seat {
  padding: 10px;
  border-radius: var(--radius-sm);
  background: rgba(255, 255, 255, 0.03);
  border: 1px solid rgba(148, 163, 184, 0.12);
}

.trick-seat.winner {
  background: var(--accent-soft);
  border-color: rgba(34, 197, 94, 0.4);
}

.trick-seat-top {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 8px;
  gap: 6px;
}

.trick-player {
  font-size: 13px;
  font-weight: 600;
}

.won-pts {
  font-size: 12px;
  font-weight: 700;
  color: #4ade80;
}

.trick-cards {
  display: flex;
  gap: 5px;
  flex-wrap: wrap;
  margin-bottom: 6px;
}

.trick-eval {
  font-size: 11px;
  color: var(--text-muted);
}

.summary-box {
  margin-top: 14px;
  padding: 18px;
  text-align: center;
}

.summary-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 8px;
  margin-bottom: 12px;
}

.summary-item {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 8px 12px;
  border-radius: var(--radius-sm);
  background: rgba(255, 255, 255, 0.04);
  font-size: 13px;
}

.summary-delta {
  color: #4ade80;
}

.summary-check {
  font-size: 12px;
  color: var(--text-muted);
  margin-bottom: 14px;
}

.host-wait {
  font-size: 13px;
  color: var(--text-muted);
}

.gameover-card {
  text-align: center;
  padding: 32px 24px;
}

.trophy {
  display: inline-block;
  font-size: 42px;
  margin-bottom: 10px;
}

.gameover-card h2 {
  font-size: 26px;
  margin-bottom: 8px;
}

.gameover-card p {
  color: var(--text-muted);
  margin-bottom: 20px;
}

.final-actions {
  display: flex;
  justify-content: center;
  flex-wrap: wrap;
  gap: 10px;
}

@media (max-width: 680px) {
  .groups-grid,
  .trick-seats,
  .summary-grid {
    grid-template-columns: 1fr;
  }

  .empty-slot {
    width: 50px;
    height: 72px;
  }
}
</style>
