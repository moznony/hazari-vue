<template>
  <div class="container play-container">
    <div class="view-header" :class="{ compact: Boolean(view) }">
      <div>
        <h1>{{ view ? 'Hazari Match' : 'Solo vs 3 Bots' }}</h1>
        <p v-if="!view">Unbiased randomized 52-card deal · arrange your own 3-3-3-4 hand.</p>
      </div>
      <button
        v-if="view"
        type="button"
        class="btn-danger-ghost compact"
        @click="resetMatch"
      >
        Exit Match
      </button>
    </div>

    <DisclaimerBanner v-if="!view" compact class="mb-16" />

    <!-- Start Solo Setup -->
    <form v-if="!view" class="glass solo-setup" @submit.prevent="onStart">
      <h2>Start Solo Match</h2>
      <p class="setup-desc">
        Play against <strong>Riya</strong>, <strong>Kabir</strong>, and <strong>Meera</strong>
        (AI bots with slightly different strategies). Progress auto-saves in your browser.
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
      @next-deal="finishReveal"
      @rematch="onRematch"
      @leave="resetMatch"
    />
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import DisclaimerBanner from '../components/DisclaimerBanner.vue'
import HazariTable from '../components/HazariTable.vue'
import { usePlayMatch } from '../composables/usePlayMatch.js'

const { playerName, view, load, startMatch, submitHand, finishReveal, resetMatch } = usePlayMatch()
const nameInput = ref('')
const submitError = ref('')

onMounted(() => {
  load()
  nameInput.value = playerName.value === 'You' ? '' : playerName.value
})

const onStart = () => {
  submitError.value = ''
  startMatch(nameInput.value || 'You')
}

const onSubmitHand = (groups) => {
  submitError.value = ''
  const res = submitHand(groups)
  if (!res.ok) {
    submitError.value = res.errors?.[0] || 'Please fix your card arrangement.'
  }
}

const onRematch = () => {
  submitError.value = ''
  startMatch(playerName.value || 'You')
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

.compact {
  padding: 7px 12px;
  font-size: 12px;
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
