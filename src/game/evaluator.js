import { RANK_LABELS } from './deck.js'

/**
 * @typedef {import('./deck.js').Card} Card
 * @typedef {{
 *   tier: number,
 *   tuple: [number, number, number, number],
 *   name: string,
 *   detail: string,
 *   activeCardIds: string[],
 *   points: number
 * }} HandEvaluation
 */

export const HAND_TIERS = /** @type {const} */ ({
  INDI: 0,
  PAIR: 1,
  COLOUR: 2,
  RUN: 3,
  COLOUR_RUN: 4,
  TROY: 5,
})

export const HAND_NAMES = {
  [HAND_TIERS.INDI]: 'Indi',
  [HAND_TIERS.PAIR]: 'Pair',
  [HAND_TIERS.COLOUR]: 'Colour',
  [HAND_TIERS.RUN]: 'Run',
  [HAND_TIERS.COLOUR_RUN]: 'Colour Run',
  [HAND_TIERS.TROY]: 'Troy',
}

/**
 * Detect straight/run rank order for classic Bangladeshi Hazari:
 *   A-K-Q (14) > A-2-3 (13) > K-Q-J (12) > ... > 4-3-2 (3)
 * Returns null if not a 3-card run.
 * @param {number[]} sortedDesc
 * @returns {{ value: number, label: string } | null}
 */
function detectRun(sortedDesc) {
  const [a, b, c] = sortedDesc
  if (a === 14 && b === 13 && c === 12) {
    return { value: 14, label: 'A-K-Q' }
  }
  if (a === 14 && b === 3 && c === 2) {
    return { value: 13, label: 'A-2-3' }
  }
  if (a - b === 1 && b - c === 1) {
    return {
      value: a - 1,
      label: `${RANK_LABELS[a]}-${RANK_LABELS[b]}-${RANK_LABELS[c]}`,
    }
  }
  return null
}

/**
 * Evaluate exactly 3 cards.
 * @param {Card[]} cards
 * @returns {HandEvaluation}
 */
export function evaluateThreeCards(cards) {
  if (!Array.isArray(cards) || cards.length !== 3) {
    throw new Error('evaluateThreeCards requires exactly 3 cards')
  }

  const ranks = cards.map((c) => c.rank).sort((a, b) => b - a)
  const [r1, r2, r3] = ranks
  const isFlush = cards[0].suit === cards[1].suit && cards[1].suit === cards[2].suit
  const run = detectRun(ranks)
  const points = cards[0].points + cards[1].points + cards[2].points
  const activeCardIds = cards.map((c) => c.id)

  // Troy (Three of a kind)
  if (r1 === r2 && r2 === r3) {
    return {
      tier: HAND_TIERS.TROY,
      tuple: [HAND_TIERS.TROY, r1, r2, r3],
      name: HAND_NAMES[HAND_TIERS.TROY],
      detail: `${RANK_LABELS[r1]}-${RANK_LABELS[r1]}-${RANK_LABELS[r1]}`,
      activeCardIds,
      points,
    }
  }

  // Colour Run (Straight Flush)
  if (isFlush && run) {
    return {
      tier: HAND_TIERS.COLOUR_RUN,
      tuple: [HAND_TIERS.COLOUR_RUN, run.value, 0, 0],
      name: HAND_NAMES[HAND_TIERS.COLOUR_RUN],
      detail: run.label,
      activeCardIds,
      points,
    }
  }

  // Run (Straight)
  if (run) {
    return {
      tier: HAND_TIERS.RUN,
      tuple: [HAND_TIERS.RUN, run.value, 0, 0],
      name: HAND_NAMES[HAND_TIERS.RUN],
      detail: run.label,
      activeCardIds,
      points,
    }
  }

  // Colour (Flush)
  if (isFlush) {
    return {
      tier: HAND_TIERS.COLOUR,
      tuple: [HAND_TIERS.COLOUR, r1, r2, r3],
      name: HAND_NAMES[HAND_TIERS.COLOUR],
      detail: `${RANK_LABELS[r1]} high`,
      activeCardIds,
      points,
    }
  }

  // Pair
  if (r1 === r2 || r2 === r3) {
    const pairRank = r1 === r2 ? r1 : r2
    const kicker = r1 === r2 ? r3 : r1
    return {
      tier: HAND_TIERS.PAIR,
      tuple: [HAND_TIERS.PAIR, pairRank, kicker, 0],
      name: HAND_NAMES[HAND_TIERS.PAIR],
      detail: `${RANK_LABELS[pairRank]}s (${RANK_LABELS[kicker]})`,
      activeCardIds,
      points,
    }
  }

  // Indi (High Card)
  return {
    tier: HAND_TIERS.INDI,
    tuple: [HAND_TIERS.INDI, r1, r2, r3],
    name: HAND_NAMES[HAND_TIERS.INDI],
    detail: `${RANK_LABELS[r1]} high`,
    activeCardIds,
    points,
  }
}

/**
 * Compare two evaluations. Returns > 0 if a is stronger, < 0 if b is stronger, 0 if tied.
 * @param {HandEvaluation} a
 * @param {HandEvaluation} b
 * @returns {number}
 */
export function compareEvaluations(a, b) {
  for (let i = 0; i < 4; i += 1) {
    if (a.tuple[i] !== b.tuple[i]) {
      return a.tuple[i] - b.tuple[i]
    }
  }
  return 0
}

/**
 * Evaluate a 3-card or 4-card Hazari group.
 * For 4 cards, checks all C(4,3)=4 subsets for best strength while summing ALL 4 cards' points.
 * @param {Card[]} cards
 * @returns {HandEvaluation}
 */
export function evaluateGroup(cards) {
  if (!Array.isArray(cards) || (cards.length !== 3 && cards.length !== 4)) {
    throw new Error('evaluateGroup requires 3 or 4 cards')
  }

  if (cards.length === 3) {
    return evaluateThreeCards(cards)
  }

  let best = null
  for (let skip = 0; skip < 4; skip += 1) {
    const subset = cards.filter((_, idx) => idx !== skip)
    const evalResult = evaluateThreeCards(subset)
    if (!best || compareEvaluations(evalResult, best) > 0) {
      best = evalResult
    }
  }

  const totalPoints = cards.reduce((sum, c) => sum + c.points, 0)
  return {
    ...best,
    points: totalPoints,
  }
}
