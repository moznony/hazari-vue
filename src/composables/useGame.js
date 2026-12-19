import { ref, watch } from 'vue'

const STORAGE_KEY = 'hazari'

export const useGame = () => {
  const players = ref([])
  const scores = ref([])
  const winner = ref(null)

  const setPlayers = (names) => {
    players.value = names
    scores.value = names.map(() => 0)
    winner.value = null
  }

  const addScore = (i, val) => {
    if (typeof scores.value[i] !== 'number' || !Number.isFinite(val)) return
    scores.value[i] += val

    if (scores.value[i] >= 1000 && !winner.value) {
      winner.value = players.value[i]
    }
  }

  // Auto save
  watch(
    [players, scores, winner],
    () => {
      try {
        localStorage.setItem(
          STORAGE_KEY,
          JSON.stringify({
            players: players.value,
            scores: scores.value,
            winner: winner.value,
          })
        )
      } catch {
        // Ignore storage quota or privacy-mode failures
      }
    },
    { deep: true }
  )

  const loadGame = () => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY)
      if (!raw) return
      const data = JSON.parse(raw)
      if (data && Array.isArray(data.players) && Array.isArray(data.scores)) {
        players.value = data.players
        scores.value = data.players.map((_, idx) =>
          typeof data.scores[idx] === 'number' ? data.scores[idx] : 0
        )
        winner.value = typeof data.winner === 'string' ? data.winner : null
      }
    } catch {
      localStorage.removeItem(STORAGE_KEY)
    }
  }

  const resetGame = () => {
    scores.value = players.value.map(() => 0)
    winner.value = null
  }

  return {
    players,
    scores,
    winner,
    setPlayers,
    addScore,
    loadGame,
    resetGame,
  }
}
