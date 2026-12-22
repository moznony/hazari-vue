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
const MAX_HISTORY = 30

function cloneState(obj) {
  return JSON.parse(JSON.stringify(obj))
}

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
  /** @type {import('vue').Ref<Array<{ state: any, submittedGroups: any }>>} */
  const history = ref([])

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
          history: history.value,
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
        history.value = Array.isArray(parsed.history) ? parsed.history.slice(-MAX_HISTORY) : []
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
    history.value = []
    save()
  }

  const restartMatch = () => {
    if (!rawState.value) return
    const seats = rawState.value.players.map((p) => ({
      name: p.name,
      isBot: p.isBot,
      botStyle: p.botStyle,
    }))
    const state = createMatchState(seats, {
      targetScore: rawState.value.targetScore,
      enforceDescending: rawState.value.enforceDescending,
    })
    startNewDeal(state)
    rawState.value = state
    history.value = []
    save()
  }

  const submitHand = (groups) => {
    if (!rawState.value) return { ok: false, errors: ['No active match.'] }
    // Snapshot the pre-submission state (same deal, exact scores, exact bot hands)
    // so the player can undo a deal — or step back deal-by-deal across the whole match.
    const snapshot = {
      state: cloneState(rawState.value),
      submittedGroups: cloneState(groups),
    }
    const res = submitArrangement(rawState.value, 0, groups)
    if (res.ok) {
      history.value = [...history.value, snapshot].slice(-MAX_HISTORY)
      save()
    }
    return res
  }

  const undoDeal = () => {
    if (!history.value.length) return false
    const previous = history.value[history.value.length - 1]
    history.value = history.value.slice(0, -1)

    const restored = cloneState(previous.state)
    // Restore the player's submitted groups unlocked so they can tweak right away
    if (Array.isArray(previous.submittedGroups)) {
      restored.arrangements[0] = cloneState(previous.submittedGroups)
    }
    restored.players[0].ready = false
    restored.phase = 'arranging'
    restored.lastDeal = null

    rawState.value = restored
    save()
    return true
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
    history.value = []
    save()
  }

  const canUndo = computed(() => history.value.length > 0)
  const undoTargetDeal = computed(() =>
    history.value.length ? history.value[history.value.length - 1].state.dealNumber : null
  )
  const undoCount = computed(() => history.value.length)

  const view = computed(() =>
    rawState.value ? projectStateForSeat(rawState.value, 0) : null
  )

  return {
    playerName,
    view,
    canUndo,
    undoTargetDeal,
    undoCount,
    load,
    startMatch,
    restartMatch,
    submitHand,
    undoDeal,
    finishReveal,
    resetMatch,
  }
}
