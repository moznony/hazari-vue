import { ref, computed } from 'vue'
import {
  BOT_PROFILES,
  createMatchState,
  pickRandomBots,
  projectStateForSeat,
  startNewDeal,
  submitArrangement,
} from '../game/engine.js'

const STORAGE_KEY = 'hazari_play_v1'
const RECENT_BOTS_KEY = 'hazari_recent_bots_v1'

function loadRecentBots() {
  try {
    const raw = localStorage.getItem(RECENT_BOTS_KEY)
    const parsed = raw ? JSON.parse(raw) : []
    return Array.isArray(parsed) ? parsed : []
  } catch {
    return []
  }
}

function saveRecentBots(names) {
  try {
    localStorage.setItem(RECENT_BOTS_KEY, JSON.stringify(names))
  } catch {
    // Ignore storage failures in private mode
  }
}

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
        // Clean legacy "(Bot)" suffix from previously saved solo matches
        for (const p of parsed.state.players) {
          if (p.isBot && typeof p.name === 'string') {
            p.name = p.name.replace(/\s*\(Bot\)$/i, '')
          }
        }
        rawState.value = parsed.state
      }
    } catch {
      localStorage.removeItem(STORAGE_KEY)
    }
  }

  const startMatch = (name = 'You') => {
    const clean = name.trim() || 'You'
    playerName.value = clean

    // Rotate through the full shuffled bot roster without repeating recent opponents
    let recent = loadRecentBots()
    if (BOT_PROFILES.length - recent.length < 3) {
      recent = []
    }
    const chosenBots = pickRandomBots(3, recent)
    saveRecentBots([...recent, ...chosenBots.map((b) => b.name)])

    const state = createMatchState([
      { name: clean, isBot: false },
      ...chosenBots.map((b) => ({ name: b.name, isBot: true, botStyle: b.botStyle })),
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
