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
  /** @type {import('vue').Ref<{ state: any, submittedGroups: any } | null>} */
  const undoEntry = ref(null)
  /** @type {import('vue').Ref<{ state: any } | null>} */
  const redoEntry = ref(null)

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
          undoEntry: undoEntry.value,
          redoEntry: redoEntry.value,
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
        // Support loading either single undoEntry or migrating legacy history array (last 1 entry only)
        if (parsed.undoEntry?.state) {
          undoEntry.value = parsed.undoEntry
        } else if (Array.isArray(parsed.history) && parsed.history.length > 0) {
          undoEntry.value = parsed.history[parsed.history.length - 1]
        } else {
          undoEntry.value = null
        }
        redoEntry.value = parsed.redoEntry?.state ? parsed.redoEntry : null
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
    undoEntry.value = null
    redoEntry.value = null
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
    undoEntry.value = null
    redoEntry.value = null
    save()
  }

  const submitHand = (groups) => {
    if (!rawState.value) return { ok: false, errors: ['No active match.'] }
    // Snapshot only the single latest deal so Undo steps back by 1 deal (never wipes back to Deal 1).
    const snapshot = {
      state: cloneState(rawState.value),
      submittedGroups: cloneState(groups),
    }
    const res = submitArrangement(rawState.value, 0, groups)
    if (res.ok) {
      undoEntry.value = snapshot
      redoEntry.value = null
      save()
    }
    return res
  }

  const undoDeal = () => {
    if (!rawState.value || !undoEntry.value) return false

    const currentSnapshot = { state: cloneState(rawState.value) }
    const target = undoEntry.value

    const restored = cloneState(target.state)
    // Restore the player's submitted groups unlocked so they can tweak right away
    if (Array.isArray(target.submittedGroups)) {
      restored.arrangements[0] = cloneState(target.submittedGroups)
    }
    restored.players[0].ready = false
    restored.phase = 'arranging'
    restored.lastDeal = null

    redoEntry.value = currentSnapshot
    undoEntry.value = null
    rawState.value = restored
    save()
    return true
  }

  const redoDeal = () => {
    if (!rawState.value || !redoEntry.value) return false

    const previousSnapshot = {
      state: cloneState(rawState.value),
      submittedGroups: Array.isArray(rawState.value.arrangements?.[0])
        ? cloneState(rawState.value.arrangements[0])
        : null,
    }
    const target = cloneState(redoEntry.value.state)

    undoEntry.value = previousSnapshot
    redoEntry.value = null
    rawState.value = target
    save()
    return true
  }

  const finishReveal = () => {
    if (!rawState.value) return
    if (rawState.value.winnerSeat !== null) {
      rawState.value.phase = 'game_over'
      redoEntry.value = null
      save()
      return
    }
    startNewDeal(rawState.value)
    redoEntry.value = null
    save()
  }

  const resetMatch = () => {
    rawState.value = null
    undoEntry.value = null
    redoEntry.value = null
    save()
  }

  const canUndo = computed(() => Boolean(undoEntry.value))
  const canRedo = computed(() => Boolean(redoEntry.value))
  const undoTargetDeal = computed(() => undoEntry.value?.state?.dealNumber ?? null)
  const redoTargetDeal = computed(() => redoEntry.value?.state?.dealNumber ?? null)

  const view = computed(() =>
    rawState.value ? projectStateForSeat(rawState.value, 0) : null
  )

  return {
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
  }
}
