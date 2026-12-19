import { ref, computed } from 'vue'
import {
  BOT_PROFILES,
  createMatchState,
  projectStateForSeat,
  startNewDeal,
  submitArrangement,
} from '../game/engine.js'

const STORAGE_KEY = 'hazari_play_v1'

export function usePlayMatch() {
  const rawState = ref(null)
  const playerName = ref('You')

  const save = () => {
    try {
      if (!rawState.value) {
        localStorage.removeItem(STORAGE_KEY)
        return
      }
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({
          version: 1,
          playerName: playerName.value,
          state: rawState.value,
        })
      )
    } catch {
      // Ignore storage failures in private mode
    }
  }

  const load = () => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY)
      if (!raw) return
      const parsed = JSON.parse(raw)
      if (parsed?.version === 1 && parsed?.state?.players?.length === 4) {
        playerName.value = typeof parsed.playerName === 'string' ? parsed.playerName : 'You'
        rawState.value = parsed.state
      }
    } catch {
      localStorage.removeItem(STORAGE_KEY)
    }
  }

  const startMatch = (name = 'You') => {
    const clean = name.trim() || 'You'
    playerName.value = clean
    const state = createMatchState([
      { name: clean, isBot: false },
      { name: BOT_PROFILES[0].name, isBot: true, botStyle: BOT_PROFILES[0].botStyle },
      { name: BOT_PROFILES[1].name, isBot: true, botStyle: BOT_PROFILES[1].botStyle },
      { name: BOT_PROFILES[2].name, isBot: true, botStyle: BOT_PROFILES[2].botStyle },
    ])
    startNewDeal(state)
    rawState.value = state
    save()
  }

  const submitHand = (groups) => {
    if (!rawState.value) return { ok: false, errors: ['No active match.'] }
    const res = submitArrangement(rawState.value, 0, groups)
    if (res.ok) save()
    return res
  }

  const finishReveal = () => {
    if (!rawState.value) return
    if (rawState.value.winnerSeat !== null) {
      rawState.value.phase = 'game_over'
      save()
      return
    }
    startNewDeal(rawState.value)
    save()
  }

  const resetMatch = () => {
    rawState.value = null
    save()
  }

  const view = computed(() =>
    rawState.value ? projectStateForSeat(rawState.value, 0) : null
  )

  return {
    playerName,
    view,
    load,
    startMatch,
    submitHand,
    finishReveal,
    resetMatch,
  }
}
