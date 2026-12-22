<template>
  <div class="container play-container">
    <div class="view-header" :class="{ compact: Boolean(view) }">
      <div>
        <h1>{{ view ? 'Hazari Match' : 'Solo vs 3 Bots' }}</h1>
        <p v-if="!view">Unbiased randomized 52-card deal · arrange your own 3-3-3-4 hand.</p>
      </div>
      <div v-if="view" class="header-actions">
        <button
          v-if="canUndo"
          type="button"
          class="btn-warning-ghost compact"
          :title="`Undo 1 deal back to Deal ${undoTargetDeal}`"
          @click="onUndoDeal"
        >
          Undo
        </button>
        <button
          v-if="canRedo"
          type="button"
          class="btn-secondary compact redo-btn"
          :title="`Redo forward to Deal ${redoTargetDeal}`"
          @click="onRedoDeal"
        >
          Redo
        </button>
        <button
          type="button"
          class="btn-secondary compact"
          :class="{ 'confirm-restart': confirmRestart }"
          :title="confirmRestart ? 'Click again to reset scores to 0–0 with same players' : 'Restart whole match at 0–0'"
          @click="onRestartClick"
        >
          {{ confirmRestart ? 'Confirm Reset?' : 'Restart' }}
        </button>
        <button
          type="button"
          class="btn-danger-ghost compact"
          @click="onExit"
        >
          Exit Match
        </button>
      </div>
    </div>

    <DisclaimerBanner v-if="!view" compact class="mb-16" />

    <!-- Start Solo Setup -->
    <form v-if="!view" class="glass solo-setup" @submit.prevent="onStart">
      <h2>Start Solo Match</h2>
      <p class="setup-desc">
        Play against 3 randomized AI opponents rotated each match from our player roster.
        Progress auto-saves in your browser.
      </p>

      <div class="field">
        <label for="solo-player-name">Your Name</label>
        <input
          id="solo-player-name"
          v-model="nameInput"
          name="solo_player_name"
          type="text"
          autocomplete="name"
          maxlength="24"
          placeholder="You"
        />
      </div>

      <button type="submit" class="btn-block">Deal 13 Cards</button>
    </form>

    <!-- Active Table -->
    <HazariTable
      v-else
      :view="view"
      :is-solo="true"
      :can-advance-deal="true"
      :submit-error="submitError"
      @submit-hand="onSubmitHand"
      @next-deal="onNextDeal"
      @rematch="onRematch"
      @leave="onExit"
    />
  </div>
</template>

<script setup>
import { ref, onMounted, onBeforeUnmount } from 'vue'
import DisclaimerBanner from '../components/DisclaimerBanner.vue'
import HazariTable from '../components/HazariTable.vue'
import { usePlayMatch } from '../composables/usePlayMatch.js'

const {
  playerName,
  view,
  canUndo,
  canRedo,
  undoTargetDeal,
  redoTargetDeal,
  load,
  startMatch,
  restartMatch,
  submitHand,
  undoDeal,
  redoDeal,
  finishReveal,
  resetMatch,
} = usePlayMatch()

const nameInput = ref('')
const submitError = ref('')
const confirmRestart = ref(false)
let restartTimer = null

const clearRestartConfirm = () => {
  confirmRestart.value = false
  if (restartTimer) {
    clearTimeout(restartTimer)
    restartTimer = null
  }
}

onMounted(() => {
  load()
  nameInput.value = playerName.value === 'You' ? '' : playerName.value
})

onBeforeUnmount(() => {
  clearRestartConfirm()
})

const onStart = () => {
  submitError.value = ''
  clearRestartConfirm()
  startMatch(nameInput.value || 'You')
}

const onSubmitHand = (groups) => {
  submitError.value = ''
  clearRestartConfirm()
  const res = submitHand(groups)
  if (!res.ok) {
    submitError.value = res.errors?.[0] || 'Please fix your card arrangement.'
  }
}

const onUndoDeal = () => {
  submitError.value = ''
  clearRestartConfirm()
  undoDeal()
}

const onRedoDeal = () => {
  submitError.value = ''
  clearRestartConfirm()
  redoDeal()
}

const onNextDeal = () => {
  submitError.value = ''
  clearRestartConfirm()
  finishReveal()
}

const onRestartClick = () => {
  if (!confirmRestart.value) {
    confirmRestart.value = true
    restartTimer = setTimeout(clearRestartConfirm, 4000)
    return
  }
  submitError.value = ''
  clearRestartConfirm()
  restartMatch()
}

const onRematch = () => {
  submitError.value = ''
  clearRestartConfirm()
  startMatch(playerName.value || 'You')
}

const onExit = () => {
  submitError.value = ''
  clearRestartConfirm()
  resetMatch()
}
</script>

<style scoped>
.play-container {
  max-width: 820px;
}

.view-header {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  margin-bottom: 14px;
}

.view-header.compact {
  margin-bottom: 8px;
}

.view-header.compact h1 {
  font-size: 19px;
}

.view-header h1 {
  font-size: 24px;
}

.view-header p {
  font-size: 13.5px;
  color: var(--text-muted);
}

.header-actions {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 6px;
}

.compact {
  padding: 7px 11px;
  font-size: 12px;
  white-space: nowrap;
}

.confirm-restart {
  background: rgba(245, 158, 11, 0.2);
  border-color: rgba(245, 158, 11, 0.55);
  color: #fde68a;
}

.redo-btn {
  border-color: rgba(34, 197, 94, 0.35);
  color: #4ade80;
}

.redo-btn:hover:not(:disabled) {
  background: rgba(34, 197, 94, 0.14);
  border-color: rgba(34, 197, 94, 0.55);
}

.mb-16 {
  margin-bottom: 16px;
}

.solo-setup {
  max-width: 460px;
  margin: 12px auto 0;
}

.solo-setup h2 {
  font-size: 19px;
  margin-bottom: 6px;
}

.setup-desc {
  font-size: 14px;
  color: var(--text-muted);
  margin-bottom: 18px;
}

.field {
  display: flex;
  flex-direction: column;
  gap: 6px;
  margin-bottom: 16px;
}

@media (max-width: 680px) {
  .play-container {
    padding-top: 12px;
    padding-bottom: 12px;
  }
}

.field label {
  font-size: 13px;
  font-weight: 500;
  color: #cbd5e1;
}
</style>
