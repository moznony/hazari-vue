import { compareEvaluations, evaluateGroup } from './evaluator.js'

/**
 * @typedef {import('./deck.js').Card} Card
 * @typedef {import('./evaluator.js').HandEvaluation} HandEvaluation
 */

export const GROUP_SIZES = /** @type {const} */ ([3, 3, 3, 4])
export const DEAL_TOTAL_POINTS = 360
export const TARGET_SCORE = 1000

/**
 * Validate a 4-group [3, 3, 3, 4] arrangement.
 * By default, only checks structural integrity (sizes, uniqueness, all 13 dealt cards)
 * so regional/house-rule variations and manual player mistakes are allowed without warnings.
 * Pass `{ enforceDescending: true }` only when strict descending G1 >= G2 >= G3 >= G4 is desired.
 * @param {Card[][]} groups
 * @param {Card[]} [expectedHand]
 * @param {{ enforceDescending?: boolean }} [options]
 * @returns {{
 *   valid: boolean,
 *   errors: string[],
 *   evaluations: (HandEvaluation | null)[],
 *   invalidLinks: boolean[]
 * }}
 */
export function validateArrangement(groups, expectedHand, options = {}) {
  const { enforceDescending = false } = options
  const errors = []
  /** @type {(HandEvaluation | null)[]} */
  const evaluations = [null, null, null, null]
  const invalidLinks = [false, false, false]

  if (!Array.isArray(groups) || groups.length !== 4) {
    return {
      valid: false,
      errors: ['You need 4 groups (3-3-3-4).'],
      evaluations,
      invalidLinks,
    }
  }

  let sizesOk = true
  const seenIds = new Set()

  for (let i = 0; i < 4; i += 1) {
    const group = groups[i] || []
    if (group.length !== GROUP_SIZES[i]) {
      sizesOk = false
    } else {
      evaluations[i] = evaluateGroup(group)
    }

    for (const card of group) {
      if (seenIds.has(card.id)) {
        errors.push('Duplicate card detected in your arrangement.')
      }
      seenIds.add(card.id)
    }
  }

  if (!sizesOk) {
    errors.push('Place 3 cards in Groups 1–3 and 4 cards in Group 4.')
  }

  if (expectedHand) {
    const expectedIds = new Set(expectedHand.map((c) => c.id))
    if (seenIds.size !== expectedIds.size) {
      errors.push('All 13 dealt cards must be assigned.')
    } else {
      for (const id of seenIds) {
        if (!expectedIds.has(id)) {
          errors.push('Arrangement contains a card not in your dealt hand.')
          break
        }
      }
    }
  }

  // Optional strict descending check G1 >= G2 >= G3 >= G4
  if (enforceDescending) {
    for (let i = 0; i < 3; i += 1) {
      const upper = evaluations[i]
      const lower = evaluations[i + 1]
      if (upper && lower && compareEvaluations(upper, lower) < 0) {
        invalidLinks[i] = true
        errors.push(`Group ${i + 1} (${upper.name}) cannot be weaker than Group ${i + 2} (${lower.name}).`)
      }
    }
  }

  return {
    valid: errors.length === 0,
    errors,
    evaluations,
    invalidLinks,
  }
}

/**
 * Resolve one trick across 2 to 4 seats.
 * Exact ties split the trick's points evenly, with any remainder assigned
 * in rotational order starting from leadSeat (conserving exact dealt points).
 * @param {Card[][]} seatGroups - 1 group per seated player (2..4)
 * @param {number} [leadSeat]
 * @returns {{
 *   evaluations: HandEvaluation[],
 *   winnerSeats: number[],
 *   isTie: boolean,
 *   trickPoints: number,
 *   pointsAwarded: number[]
 * }}
 */
export function resolveTrick(seatGroups, leadSeat = 0) {
  if (!Array.isArray(seatGroups) || seatGroups.length < 2 || seatGroups.length > 4) {
    throw new Error('resolveTrick requires between 2 and 4 seat groups')
  }

  const count = seatGroups.length
  const safeLead = ((leadSeat % count) + count) % count
  const evaluations = seatGroups.map((g) => evaluateGroup(g))
  const trickPoints = evaluations.reduce((sum, ev) => sum + ev.points, 0)

  let bestEval = evaluations[0]
  for (let i = 1; i < count; i += 1) {
    if (compareEvaluations(evaluations[i], bestEval) > 0) {
      bestEval = evaluations[i]
    }
  }

  // Collect tied winners in rotational order starting from leadSeat
  const winnerSeats = []
  for (let offset = 0; offset < count; offset += 1) {
    const seat = (safeLead + offset) % count
    if (compareEvaluations(evaluations[seat], bestEval) === 0) {
      winnerSeats.push(seat)
    }
  }

  const pointsAwarded = Array(count).fill(0)
  const baseShare = Math.floor(trickPoints / winnerSeats.length)
  let remainder = trickPoints % winnerSeats.length

  for (const seat of winnerSeats) {
    pointsAwarded[seat] = baseShare + (remainder > 0 ? 1 : 0)
    if (remainder > 0) remainder -= 1
  }

  return {
    evaluations,
    winnerSeats,
    isTie: winnerSeats.length > 1,
    trickPoints,
    pointsAwarded,
  }
}

/**
 * Resolve all 4 tricks of a deal across 2 to 4 players.
 * Lead seat advances to the previous trick's primary winner.
 * @param {Card[][][]} arrangementsBySeat - N players x 4 groups
 * @param {number} [initialLeadSeat]
 */
export function resolveDeal(arrangementsBySeat, initialLeadSeat = 0) {
  const count = arrangementsBySeat.length
  const tricks = []
  const roundPoints = Array(count).fill(0)
  let leadSeat = ((initialLeadSeat % count) + count) % count

  for (let round = 0; round < 4; round += 1) {
    const seatGroups = arrangementsBySeat.map((groups) => groups[round])
    const trick = resolveTrick(seatGroups, leadSeat)
    tricks.push({
      round,
      leadSeat,
      cardsBySeat: seatGroups,
      ...trick,
    })

    for (let s = 0; s < count; s += 1) {
      roundPoints[s] += trick.pointsAwarded[s]
    }

    leadSeat = trick.winnerSeats[0]
  }

  const totalPoints = roundPoints.reduce((a, b) => a + b, 0)
  return {
    tricks,
    roundPoints,
    totalPoints,
  }
}

/**
 * Check match outcome strictly AFTER a full deal finishes.
 * Highest score >= TARGET_SCORE wins; exact ties at the top trigger Sudden Death.
 * @param {number[]} totalScores
 * @param {number} [target]
 * @returns {{ winnerSeat: number | null, tiedTopSeats: number[], isSuddenDeath: boolean }}
 */
export function checkMatchWinner(totalScores, target = TARGET_SCORE) {
  const maxScore = Math.max(...totalScores)
  if (maxScore < target) {
    return { winnerSeat: null, tiedTopSeats: [], isSuddenDeath: false }
  }

  const tiedTopSeats = []
  for (let i = 0; i < totalScores.length; i += 1) {
    if (totalScores[i] === maxScore) {
      tiedTopSeats.push(i)
    }
  }

  if (tiedTopSeats.length === 1) {
    return {
      winnerSeat: tiedTopSeats[0],
      tiedTopSeats,
      isSuddenDeath: false,
    }
  }

  return {
    winnerSeat: null,
    tiedTopSeats,
    isSuddenDeath: true,
  }
}
