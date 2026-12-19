import { dealFourHands, sortCardsDesc } from './deck.js'
import { arrangeBotHand } from './ai.js'
import { checkMatchWinner, resolveDeal, TARGET_SCORE, validateArrangement } from './rules.js'

/**
 * @typedef {import('./deck.js').Card} Card
 * @typedef {import('./ai.js').BotStyle} BotStyle
 * @typedef {{
 *   seat: number,
 *   name: string,
 *   isBot: boolean,
 *   botStyle: BotStyle,
 *   connected: boolean,
 *   ready: boolean,
 *   score: number
 * }} PlayerSeat
 */

export const BOT_PROFILES = [
  { name: 'Riya (Bot)', botStyle: /** @type {BotStyle} */ ('aggressive') },
  { name: 'Kabir (Bot)', botStyle: /** @type {BotStyle} */ ('balanced') },
  { name: 'Meera (Bot)', botStyle: /** @type {BotStyle} */ ('aggressive') },
  { name: 'Dev (Bot)', botStyle: /** @type {BotStyle} */ ('balanced') },
]

/**
 * Create a fresh 4-seat Hazari match state.
 * @param {Array<{ name: string, isBot: boolean, botStyle?: BotStyle }>} seats
 * @param {{ targetScore?: number }} [options]
 */
export function createMatchState(seats, options = {}) {
  if (!Array.isArray(seats) || seats.length !== 4) {
    throw new Error('Hazari requires exactly 4 seats')
  }

  return {
    version: 1,
    phase: 'lobby', // 'lobby' | 'arranging' | 'revealing' | 'game_over'
    dealNumber: 0,
    dealerSeat: 0,
    targetScore: options.targetScore ?? TARGET_SCORE,
    players: seats.map((s, idx) => ({
      seat: idx,
      name: s.name,
      isBot: Boolean(s.isBot),
      botStyle: s.botStyle || (idx % 2 === 0 ? 'aggressive' : 'balanced'),
      connected: true,
      ready: false,
      score: 0,
    })),
    hands: /** @type {Card[][]} */ ([[], [], [], []]),
    arrangements: /** @type {(Card[][] | null)[]} */ ([null, null, null, null]),
    lastDeal: null,
    winnerSeat: null,
    tiedTopSeats: [],
    isSuddenDeath: false,
  }
}

/**
 * Deal a new round, auto-arranging all bot seats privately on the authority.
 * @param {ReturnType<typeof createMatchState>} state
 * @param {(maxExclusive: number) => number} [rng]
 */
export function startNewDeal(state, rng) {
  const dealtHands = dealFourHands(rng).map((h) => sortCardsDesc(h))
  state.dealNumber += 1
  state.dealerSeat = state.dealNumber === 1 ? 0 : (state.dealerSeat + 1) % 4
  state.hands = dealtHands
  state.arrangements = [null, null, null, null]
  state.lastDeal = null
  state.phase = 'arranging'

  for (let i = 0; i < 4; i += 1) {
    const player = state.players[i]
    if (player.isBot) {
      state.arrangements[i] = arrangeBotHand(dealtHands[i], player.botStyle)
      player.ready = true
    } else {
      player.ready = false
    }
  }

  return state
}

/**
 * Submit and validate a player's 3-3-3-4 arrangement.
 * Automatically resolves the deal once all 4 seats are ready.
 * @param {ReturnType<typeof createMatchState>} state
 * @param {number} seatIndex
 * @param {Card[][]} groups
 * @returns {{ ok: boolean, errors?: string[], dealResolved?: boolean }}
 */
export function submitArrangement(state, seatIndex, groups) {
  if (state.phase !== 'arranging') {
    return { ok: false, errors: ['Cannot submit cards right now.'] }
  }
  if (seatIndex < 0 || seatIndex >= 4) {
    return { ok: false, errors: ['Invalid player seat.'] }
  }

  const check = validateArrangement(groups, state.hands[seatIndex])
  if (!check.valid) {
    return { ok: false, errors: check.errors }
  }

  state.arrangements[seatIndex] = groups.map((g) => sortCardsDesc(g))
  state.players[seatIndex].ready = true

  const allReady = state.players.every((p, idx) => p.ready && state.arrangements[idx] !== null)
  if (!allReady) {
    return { ok: true, dealResolved: false }
  }

  // Resolve full 4-trick deal
  const leadSeat = (state.dealerSeat + 1) % 4
  const resolved = resolveDeal(state.arrangements, leadSeat)
  for (let s = 0; s < 4; s += 1) {
    state.players[s].score += resolved.roundPoints[s]
  }

  const outcome = checkMatchWinner(
    state.players.map((p) => p.score),
    state.targetScore
  )

  state.lastDeal = {
    dealNumber: state.dealNumber,
    leadSeat,
    tricks: resolved.tricks,
    roundPoints: resolved.roundPoints,
    totalPoints: resolved.totalPoints,
    outcome,
  }
  state.winnerSeat = outcome.winnerSeat
  state.tiedTopSeats = outcome.tiedTopSeats
  state.isSuddenDeath = outcome.isSuddenDeath
  state.phase = 'revealing'

  return { ok: true, dealResolved: true }
}

/**
 * Project match state for a specific seat so opponents' hidden cards
 * are NEVER sent over the wire during the arranging phase.
 * @param {ReturnType<typeof createMatchState>} state
 * @param {number} viewerSeat
 */
export function projectStateForSeat(state, viewerSeat) {
  return {
    version: state.version,
    phase: state.phase,
    dealNumber: state.dealNumber,
    dealerSeat: state.dealerSeat,
    targetScore: state.targetScore,
    viewerSeat,
    players: state.players.map((p) => ({
      seat: p.seat,
      name: p.name,
      isBot: p.isBot,
      connected: p.connected,
      ready: p.ready,
      score: p.score,
    })),
    myHand: viewerSeat >= 0 && viewerSeat < 4 ? state.hands[viewerSeat] : [],
    myArrangement:
      viewerSeat >= 0 && viewerSeat < 4 ? state.arrangements[viewerSeat] : null,
    // Revealed tricks are only exposed once all 4 seats locked in
    lastDeal: state.phase === 'revealing' || state.phase === 'game_over' ? state.lastDeal : null,
    winnerSeat: state.winnerSeat,
    tiedTopSeats: state.tiedTopSeats,
    isSuddenDeath: state.isSuddenDeath,
  }
}
