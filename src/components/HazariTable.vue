<template>
  <div class="table-wrap">
    <MatchScoreCard
      :players="displayPlayers"
      :target-score="view.targetScore"
      :deal-number="view.dealNumber"
      :viewer-seat="view.viewerSeat"
      :deltas="showSummary ? view.lastDeal?.roundPoints : null"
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
          <button
            v-if="preAutoSnapshot"
            type="button"
            class="btn-secondary compact restore-btn"
            title="Restore your previous manual arrangement from before Auto Arrange"
            @click="handleRestorePrevious"
          >
            Undo Auto
          </button>
          <button
            type="button"
            class="btn-secondary compact auto-arrange-btn"
            title="Optionally sort your 13 cards into a valid descending arrangement"
            @click="handleAutoArrange"
          >
            Auto Arrange
          </button>
          <button type="button" class="btn-secondary compact" @click="resetToTray">
            Clear All
          </button>
        </div>
      </div>

      <div v-if="showLegend" class="glass legend-box">
        <p><strong>Hand Order:</strong> Troy (3 of a kind) &gt; Colour Run &gt; Run &gt; Colour (Flush) &gt; Pair &gt; Indi (High Card).</p>
        <p><strong>Run Order:</strong> <code>A-K-Q &gt; A-2-3 &gt; K-Q-J &gt; ... &gt; 4-3-2</code> (no wrap-around like K-A-2).</p>
        <p><strong>Group Order:</strong> Play your strongest group first: <code>Group 1 ≥ Group 2 ≥ Group 3 ≥ Group 4</code>.</p>
        <p><strong>Points:</strong> A, K, Q, J, 10 = <strong>10 pts</strong> · 2–9 = <strong>5 pts</strong> · <strong>360 pts</strong> per 52-card deal. Group 4 plays its best 3 cards for Trick 4, and all 4 cards count for points.</p>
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

      <!-- 4 Group Slots (Manual by default, optional Auto Arrange button above) -->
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
                  Group {{ gIdx }}
                  <span v-if="gIdx === 1 || gIdx === 4" class="group-role">
                    {{ gIdx === 1 ? 'Strongest' : 'Weakest' }}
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

        <!-- Unassigned Tray (sticky bottom dock on mobile = zero scrolling!) -->
        <div
          class="glass tray-box"
          :class="{ 'drag-over': dragOverZone === -1, 'has-selection': Boolean(selectedCard) }"
          @click="onTrayBackgroundClick"
          @dragover.prevent="onDragOverZone(-1)"
          @dragleave="onDragLeaveZone(-1)"
          @drop.prevent="onDropInTray"
        >
          <!-- Instant One-Tap Quick-Assign Bar when a card is selected -->
          <div v-if="selectedCard" class="quick-assign" @click.stop>
            <span class="quick-card-label">
              Move <strong>{{ selectedCard.card.label }}{{ suitSymbols[selectedCard.card.suit] }}</strong> →
            </span>
            <div class="quick-btns">
              <button
                v-for="gIdx in 4"
                :key="'q-' + gIdx"
                type="button"
                class="quick-btn"
                :disabled="selectedCard.source === gIdx - 1 || groups[gIdx - 1].length >= GROUP_SIZES[gIdx - 1]"
                @click="quickMoveSelected(gIdx - 1)"
              >
                G{{ gIdx }}
                <small>{{ groups[gIdx - 1].length }}/{{ GROUP_SIZES[gIdx - 1] }}</small>
              </button>
              <button
                v-if="selectedCard.source !== -1"
                type="button"
                class="quick-btn tray-ret"
                @click="quickMoveSelected(-1)"
              >
                Tray
              </button>
              <button
                type="button"
                class="quick-btn cancel-btn"
                aria-label="Deselect card"
                @click="selectedCard = null"
              >
                ×
              </button>
            </div>
          </div>

          <div class="tray-head">
            <h3>Your Cards ({{ tray.length }} left)</h3>
            <span class="tray-tip">Tap or drag into G1–G4</span>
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
            All 13 cards placed — tap any card to swap or return here.
          </p>

          <button
            v-if="tray.length === 0"
            type="button"
            class="btn-block dock-submit-btn"
            :disabled="submitting"
            @click.stop="handleSubmit"
          >
            {{ submitting ? 'Locking in...' : 'Lock In & Reveal Tricks' }}
          </button>
        </div>

        <!-- Honest error only after player attempts to lock in (no arranging hints!) -->
        <p v-if="localError || submitError" class="form-error" role="alert">
          {{ localError || submitError }}
        </p>

        <button
          v-if="tray.length > 0"
          type="button"
          class="btn-block submit-btn"
          disabled
        >
          Place {{ tray.length }} more card{{ tray.length === 1 ? '' : 's' }} to lock in
        </button>
      </template>
    </section>

    <!-- REVEALING & SUMMARY PHASE (One group at a time, circulating turns) -->
    <section v-else-if="view.phase === 'revealing' && view.lastDeal" class="reveal-section">
      <div class="reveal-head">
        <div>
          <h2>Deal {{ view.lastDeal.dealNumber }}</h2>
          <p class="reveal-sub">
            <template v-if="showSummary">
              All 4 groups resolved · {{ view.lastDeal.totalPoints }} total points distributed.
            </template>
            <template v-else-if="activeTrick">
              Group {{ currentTrickIdx + 1 }} of 4 ·
              {{
                trickComplete
                  ? activeTrick.isTie
                    ? 'Tie — points split!'
                    : `${view.players[activeTrick.winnerSeats[0]].name} wins this group!`
                  : `Revealing turn ${revealedTurns + 1} of ${seatCount} (${view.players[nextTurnSeat]?.name})...`
              }}
            </template>
          </p>
        </div>

        <div v-if="!showSummary && !trickComplete" class="reveal-controls">
          <button type="button" class="btn-secondary compact" @click="revealNextSeat">
            Flip Next
          </button>
          <button type="button" class="btn-secondary compact" @click="revealAllSeats">
            Show All {{ seatCount }}
          </button>
        </div>
      </div>

      <!-- Step Tabs (review completed groups anytime) -->
      <div class="step-pills" role="tablist" aria-label="Reveal progress">
        <button
          v-for="idx in 4"
          :key="'step-' + idx"
          type="button"
          role="tab"
          class="step-pill"
          :class="{
            active: !showSummary && currentTrickIdx === idx - 1,
            done: idx - 1 < maxUnlockedTrick || (idx - 1 === maxUnlockedTrick && trickComplete),
          }"
          :aria-selected="!showSummary && currentTrickIdx === idx - 1"
          :disabled="idx - 1 > maxUnlockedTrick"
          @click="goToTrick(idx - 1)"
        >
          Group {{ idx }}
        </button>
        <button
          type="button"
          role="tab"
          class="step-pill"
          :class="{ active: showSummary, done: summaryUnlocked }"
          :aria-selected="showSummary"
          :disabled="!summaryUnlocked"
          @click="openSummary"
        >
          Summary
        </button>
      </div>

      <!-- Focused Single Group Card -->
      <article
        v-if="!showSummary && activeTrick"
        :key="'trick-' + activeTrick.round"
        class="glass trick-card focused-trick"
      >
        <div class="trick-head">
          <div class="trick-title-wrap">
            <h3>Group {{ activeTrick.round + 1 }}</h3>
            <span class="lead-badge">
              Starts: {{ view.players[activeTrick.leadSeat].name }}
            </span>
            <span v-if="trickComplete && activeTrick.isTie" class="tie-badge">TIE — Split</span>
          </div>
          <span class="pts-pill">
            {{ trickComplete ? `${activeTrick.trickPoints} pts` : 'In play' }}
          </span>
        </div>

        <div class="trick-seats">
          <div
            v-for="seat in displaySeats"
            :key="seat.seatIdx"
            class="trick-seat"
            :class="{
              revealed: seat.revealed,
              'up-next': seat.upNext,
              winner: seat.winner,
            }"
          >
            <div class="trick-seat-top">
              <div class="seat-label-row">
                <span class="turn-order-pill">{{ seat.orderLabel }}</span>
                <span class="trick-player">{{ seat.name }}</span>
              </div>
              <span class="seat-badge-slot" :class="seat.badgeClass">
                {{ seat.badgeText }}
              </span>
            </div>

            <div class="trick-cards">
              <PlayingCard
                v-for="card in seat.cards"
                :key="card.id"
                :card="card"
                :face-down="!seat.revealed"
                :small="true"
                :interactive="false"
                :highlight="seat.isFinalRoundComplete && seat.activeCardIds.includes(card.id)"
                :muted="seat.isFinalRoundComplete && !seat.activeCardIds.includes(card.id)"
              />
            </div>

            <span class="trick-eval">{{ seat.evalText }}</span>
          </div>
        </div>

        <div v-if="trickComplete" class="trick-next-bar">
          <button
            v-if="currentTrickIdx < 3"
            type="button"
            class="btn-block"
            @click="goToNextGroup"
          >
            Next Group (Group {{ currentTrickIdx + 2 }}) →
          </button>
          <button
            v-else
            type="button"
            class="btn-block"
            @click="openSummary"
          >
            See Deal Summary →
          </button>
        </div>
      </article>

      <!-- Round Summary -->
      <div v-else-if="showSummary" class="glass summary-box">
        <h3 class="summary-title">Deal {{ view.lastDeal.dealNumber }} Summary</h3>
        <div class="summary-grid">
          <div v-for="p in view.players" :key="p.seat" class="summary-item">
            <span>{{ p.name }}</span>
            <strong class="summary-delta">+{{ view.lastDeal.roundPoints[p.seat] }} pts</strong>
          </div>
        </div>
        <p class="summary-check">
          Deal total: <strong>{{ view.lastDeal.totalPoints }} pts</strong>
          <span v-if="seatCount === 4"> (all 52 cards)</span>
          <span v-else> ({{ seatCount * 13 }} cards dealt · {{ 52 - seatCount * 13 }} undealt)</span>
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
import { smartSortHand } from '../game/ai.js'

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
const preAutoSnapshot = ref(null) // { groups, tray } saved before Auto Arrange overwrites a human layout
const justAutoArranged = ref(false)

const currentTrickIdx = ref(0)
const maxUnlockedTrick = ref(0)
const revealedTurns = ref(0)
const showSummary = ref(false)
const summaryUnlocked = ref(false)
let revealTimer = null

const isSubmitted = computed(() => {
  const me = props.view.players[props.view.viewerSeat]
  return Boolean(me?.ready)
})

const activeTrick = computed(() => {
  if (!props.view.lastDeal) return null
  return props.view.lastDeal.tricks[currentTrickIdx.value] || null
})

const seatCount = computed(() => props.view.players.length || 4)

const turnOrder = computed(() => {
  const count = seatCount.value
  const lead = (activeTrick.value?.leadSeat ?? 0) % count
  return Array.from({ length: count }, (_, offset) => (lead + offset) % count)
})

const trickComplete = computed(() => revealedTurns.value >= seatCount.value)
const revealDone = computed(() => showSummary.value)

const nextTurnSeat = computed(() => {
  if (trickComplete.value) return -1
  return turnOrder.value[revealedTurns.value] ?? -1
})

const ordinals = ['1st', '2nd', '3rd', '4th']
const turnOrderPosition = (seatIdx) => {
  const pos = turnOrder.value.indexOf(seatIdx)
  return pos >= 0 ? ordinals[pos] : ''
}

const isSeatRevealed = (seatIdx) => {
  const pos = turnOrder.value.indexOf(seatIdx)
  return pos >= 0 && pos < revealedTurns.value
}

// Progressive scores during reveal so Table Standings never spoil future tricks
const displayPlayers = computed(() => {
  if (props.view.phase !== 'revealing' || !props.view.lastDeal || showSummary.value) {
    return props.view.players
  }

  return props.view.players.map((p) => {
    const preDealScore = p.score - (props.view.lastDeal.roundPoints[p.seat] || 0)
    let earnedSoFar = 0
    for (let r = 0; r < props.view.lastDeal.tricks.length; r += 1) {
      if (r < currentTrickIdx.value || (r === currentTrickIdx.value && trickComplete.value)) {
        earnedSoFar += props.view.lastDeal.tricks[r].pointsAwarded[p.seat] || 0
      }
    }
    return { ...p, score: preDealScore + earnedSoFar }
  })
})

const displaySeats = computed(() => {
  const trick = activeTrick.value
  if (!trick) return []

  const done = trickComplete.value
  return Array.from({ length: seatCount.value }, (_, seatIdx) => {
    const revealed = isSeatRevealed(seatIdx)
    const pts = trick.pointsAwarded[seatIdx] || 0
    const ev = trick.evaluations[seatIdx]
    const upNext = !done && seatIdx === nextTurnSeat.value
    const winner = done && trick.winnerSeats.includes(seatIdx)

    let badgeText = ''
    let badgeClass = ''
    if (done) {
      if (pts > 0) {
        badgeText = `+${pts}`
        badgeClass = 'won-pts'
      }
    } else if (upNext) {
      badgeText = 'Up next...'
      badgeClass = 'turn-status'
    } else if (!revealed) {
      badgeText = 'Waiting'
      badgeClass = 'turn-status muted'
    }

    return {
      seatIdx,
      name: props.view.players[seatIdx]?.name || `Player ${seatIdx + 1}`,
      orderLabel: turnOrderPosition(seatIdx),
      revealed,
      upNext,
      winner,
      badgeText,
      badgeClass,
      evalText: revealed ? `${ev.name} · ${ev.detail}` : 'Hidden until turn',
      cards: trick.cardsBySeat[seatIdx] || [],
      isFinalRoundComplete: done && trick.round === 3,
      activeCardIds: ev.activeCardIds || [],
    }
  })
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

const scheduleNextTurnFlip = () => {
  clearRevealTimer()
  if (props.view.phase !== 'revealing' || !activeTrick.value || showSummary.value) return
  if (revealedTurns.value >= seatCount.value) {
    if (currentTrickIdx.value === 3) summaryUnlocked.value = true
    return
  }
  revealTimer = setTimeout(() => {
    revealedTurns.value += 1
    scheduleNextTurnFlip()
  }, 650)
}

const revealNextSeat = () => {
  clearRevealTimer()
  if (revealedTurns.value < seatCount.value) {
    revealedTurns.value += 1
    scheduleNextTurnFlip()
  }
}

const revealAllSeats = () => {
  clearRevealTimer()
  revealedTurns.value = seatCount.value
  if (currentTrickIdx.value === 3) summaryUnlocked.value = true
}

const goToTrick = (idx) => {
  if (idx < 0 || idx > maxUnlockedTrick.value) return
  clearRevealTimer()
  showSummary.value = false
  currentTrickIdx.value = idx
  // Already-visited earlier tricks show all seats immediately
  if (idx < maxUnlockedTrick.value) {
    revealedTurns.value = seatCount.value
  } else if (revealedTurns.value < seatCount.value) {
    scheduleNextTurnFlip()
  }
}

const goToNextGroup = () => {
  if (currentTrickIdx.value >= 3) {
    openSummary()
    return
  }
  clearRevealTimer()
  showSummary.value = false
  currentTrickIdx.value += 1
  if (currentTrickIdx.value > maxUnlockedTrick.value) {
    maxUnlockedTrick.value = currentTrickIdx.value
    revealedTurns.value = 0
    scheduleNextTurnFlip()
  } else {
    revealedTurns.value = seatCount.value
  }
}

const openSummary = () => {
  if (!summaryUnlocked.value && !(currentTrickIdx.value === 3 && trickComplete.value)) return
  clearRevealTimer()
  summaryUnlocked.value = true
  showSummary.value = true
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
      currentTrickIdx.value = 0
      maxUnlockedTrick.value = 0
      revealedTurns.value = 0
      showSummary.value = false
      summaryUnlocked.value = false
      preAutoSnapshot.value = null
      justAutoArranged.value = false
      if (props.view.myArrangement) {
        groups.value = props.view.myArrangement.map((g) => g.slice())
        tray.value = []
      } else {
        tray.value = props.view.myHand.slice()
        groups.value = [[], [], [], []]
      }
    } else if (props.view.phase === 'revealing') {
      currentTrickIdx.value = 0
      maxUnlockedTrick.value = 0
      revealedTurns.value = 0
      showSummary.value = false
      summaryUnlocked.value = false
      scheduleNextTurnFlip()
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
    justAutoArranged.value = false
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
  justAutoArranged.value = false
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

const quickMoveSelected = (targetZone) => {
  if (!selectedCard.value) return
  moveToZone(selectedCard.value, targetZone)
  selectedCard.value = null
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

const handleAutoArrange = () => {
  if (!props.view.myHand?.length) return
  localError.value = ''
  // Save the player's current manual layout before overwriting it (never overwrite with an empty or auto layout)
  if (!justAutoArranged.value && groups.value.some((g) => g.length > 0)) {
    preAutoSnapshot.value = {
      groups: groups.value.map((g) => g.slice()),
      tray: tray.value.slice(),
    }
  }
  const sorted = smartSortHand(props.view.myHand)
  groups.value = sorted.map((g) => g.slice())
  tray.value = []
  selectedCard.value = null
  dragState.value = null
  justAutoArranged.value = true
}

const handleRestorePrevious = () => {
  if (!preAutoSnapshot.value) return
  localError.value = ''
  groups.value = preAutoSnapshot.value.groups.map((g) => g.slice())
  tray.value = preAutoSnapshot.value.tray.slice()
  preAutoSnapshot.value = null
  justAutoArranged.value = false
  selectedCard.value = null
  dragState.value = null
}

const resetToTray = () => {
  localError.value = ''
  tray.value = props.view.myHand.slice()
  groups.value = [[], [], [], []]
  selectedCard.value = null
  dragState.value = null
  justAutoArranged.value = false
}

const handleSubmit = () => {
  localError.value = ''
  const check = validateArrangement(groups.value, props.view.myHand, { enforceDescending: true })
  if (!check.valid) {
    localError.value =
      check.errors[0] || 'In Hazari, groups must be ordered from Strongest (Group 1) to Weakest (Group 4).'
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
  flex-wrap: wrap;
  gap: 8px;
}

.compact,
.legend-toggle {
  padding: 7px 12px;
  font-size: 12px;
  white-space: nowrap;
}

.auto-arrange-btn {
  border-color: rgba(34, 197, 94, 0.35);
  color: #4ade80;
}

.auto-arrange-btn:hover:not(:disabled) {
  background: rgba(34, 197, 94, 0.14);
  border-color: rgba(34, 197, 94, 0.55);
}

.restore-btn {
  border-color: rgba(245, 158, 11, 0.4);
  color: #fcd34d;
}

.restore-btn:hover:not(:disabled) {
  background: rgba(245, 158, 11, 0.14);
  border-color: rgba(245, 158, 11, 0.6);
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

.step-pills {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  margin-top: 12px;
}

.step-pill {
  padding: 6px 12px;
  font-size: 12px;
  font-weight: 600;
  border-radius: 999px;
  background: rgba(255, 255, 255, 0.05);
  color: var(--text-subtle);
  border: 1px solid var(--border);
}

.step-pill.done {
  color: var(--text);
  border-color: rgba(148, 163, 184, 0.28);
}

.step-pill.active {
  background: var(--accent-soft);
  color: #86efac;
  border-color: rgba(34, 197, 94, 0.45);
}

.focused-trick {
  margin-top: 12px;
}

.lead-badge {
  font-size: 11px;
  font-weight: 600;
  color: #bfdbfe;
  background: rgba(59, 130, 246, 0.16);
  border: 1px solid rgba(59, 130, 246, 0.28);
  padding: 2px 8px;
  border-radius: 999px;
}

.trick-card {
  padding: 16px;
}

.trick-head {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  margin-bottom: 12px;
}

.trick-title-wrap {
  display: flex;
  flex-wrap: wrap;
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
  padding: 11px;
  border-radius: var(--radius-sm);
  background: rgba(255, 255, 255, 0.03);
  border: 1px solid rgba(148, 163, 184, 0.12);
  transition: border-color 0.2s ease, background-color 0.2s ease, transform 0.2s ease;
}

.trick-seat.up-next {
  border-color: rgba(59, 130, 246, 0.5);
  background: rgba(59, 130, 246, 0.08);
}

.trick-seat.revealed {
  animation: seatFlipIn 0.22s ease-out;
}

.trick-seat.winner {
  background: var(--accent-soft);
  border-color: rgba(34, 197, 94, 0.45);
}

@keyframes seatFlipIn {
  from {
    opacity: 0.7;
    transform: translateY(3px) scale(0.98);
  }
  to {
    opacity: 1;
    transform: translateY(0) scale(1);
  }
}

.seat-label-row {
  display: flex;
  align-items: center;
  gap: 6px;
  min-width: 0;
}

.turn-order-pill {
  font-size: 10px;
  font-weight: 700;
  color: var(--text-muted);
  background: rgba(255, 255, 255, 0.08);
  padding: 1px 6px;
  border-radius: 999px;
  flex-shrink: 0;
}

.turn-status {
  font-size: 11px;
  font-weight: 600;
  color: #93c5fd;
}

.turn-status.muted {
  color: var(--text-subtle);
  font-weight: 500;
}

.trick-next-bar {
  margin-top: 14px;
}

.summary-title {
  font-size: 17px;
  margin-bottom: 12px;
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

.quick-assign {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  padding: 8px 10px;
  margin-bottom: 10px;
  border-radius: var(--radius-sm);
  background: rgba(34, 197, 94, 0.14);
  border: 1px solid rgba(34, 197, 94, 0.35);
}

.quick-card-label {
  font-size: 12.5px;
  color: #bbf7d0;
  white-space: nowrap;
}

.quick-btns {
  display: flex;
  align-items: center;
  gap: 6px;
  flex-wrap: wrap;
}

.quick-btn {
  padding: 6px 10px;
  font-size: 12px;
  font-weight: 700;
  border-radius: 8px;
  background: linear-gradient(135deg, #22c55e, #10b981);
  color: #032116;
  gap: 4px;
}

.quick-btn small {
  font-size: 10px;
  font-weight: 600;
  opacity: 0.8;
}

.quick-btn.tray-ret {
  background: rgba(255, 255, 255, 0.1);
  color: var(--text);
  border: 1px solid var(--border);
}

.quick-btn.cancel-btn {
  padding: 6px 9px;
  background: rgba(255, 255, 255, 0.08);
  color: var(--text-muted);
  border: 1px solid var(--border);
}

.dock-submit-btn {
  margin-top: 10px;
}

@media (max-width: 680px) {
  .arrange-section .tap-hint {
    display: none;
  }

  .toolbar {
    margin-bottom: 6px;
  }

  .toolbar h2 {
    font-size: 15px;
  }

  /* Keep all 4 groups visible together in a tight 2x2 grid on phones */
  .groups-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 8px;
  }

  .group-slot {
    padding: 9px 8px;
    border-radius: 12px;
  }

  .group-head {
    margin-bottom: 6px;
    gap: 4px;
  }

  .group-title {
    font-size: 12px;
    margin-right: 4px;
  }

  .group-count,
  .pts-pill {
    font-size: 10px;
    padding: 1px 5px;
  }

  .slot-cards {
    gap: 4px;
    min-height: 58px;
  }

  .slot-cards :deep(.playing-card) {
    width: 39px !important;
    height: 56px !important;
    border-radius: 6px !important;
    padding: 2px !important;
  }

  .slot-cards :deep(.rank) {
    font-size: 10px !important;
  }

  .slot-cards :deep(.suit) {
    font-size: 8.5px !important;
  }

  .slot-cards :deep(.center-pip) {
    font-size: 14px !important;
    margin-top: 5px !important;
  }

  .slot-cards :deep(.pts-tag) {
    display: none !important;
  }

  .empty-slot {
    width: 39px;
    height: 56px;
    font-size: 16px;
    border-radius: 6px;
  }

  /* Sticky bottom hand dock with horizontal card strip -> zero scrolling! */
  .tray-box {
    position: sticky;
    bottom: max(0px, env(safe-area-inset-bottom));
    z-index: 18;
    margin: 10px -8px 0;
    padding: 10px 10px calc(10px + env(safe-area-inset-bottom));
    border-radius: 16px 16px 0 0;
    background: rgba(8, 13, 24, 0.96);
    border-color: rgba(148, 163, 184, 0.28);
    box-shadow: 0 -10px 28px rgba(0, 0, 0, 0.55);
  }

  .tray-head {
    margin-bottom: 6px;
  }

  .tray-head h3 {
    font-size: 12.5px;
  }

  .tray-tip {
    font-size: 10.5px;
  }

  .tray-cards {
    flex-wrap: nowrap;
    justify-content: flex-start;
    overflow-x: auto;
    gap: 6px;
    padding: 10px 2px 4px;
    -webkit-overflow-scrolling: touch;
    scrollbar-width: none;
  }

  .tray-cards::-webkit-scrollbar {
    display: none;
  }

  .tray-empty {
    padding: 4px 0;
    font-size: 12px;
  }

  .quick-assign {
    padding: 6px 8px;
    gap: 6px;
    margin-bottom: 6px;
  }

  .quick-btn {
    padding: 6px 8px;
    font-size: 11.5px;
  }

  .trick-seats,
  .summary-grid {
    grid-template-columns: 1fr;
  }
}
</style>
