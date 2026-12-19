import { sortCardsDesc } from './deck.js'
import { compareEvaluations, evaluateGroup, evaluateThreeCards, HAND_TIERS } from './evaluator.js'
import { validateArrangement } from './rules.js'

/**
 * @typedef {import('./deck.js').Card} Card
 * @typedef {'balanced' | 'aggressive' | 'baseline'} BotStyle
 */

/**
 * Score a 4-group arrangement under a given heuristic style.
 * @param {Card[][]} groups
 * @param {BotStyle} style
 * @returns {number}
 */
function scoreArrangement(groups, style) {
  const evs = groups.map((g) => evaluateGroup(g))
  const tierWeights =
    style === 'aggressive'
      ? [1.5, 1.0, 0.75, 0.35]
      : [1.15, 1.15, 1.05, 0.55]

  let score = 0
  for (let i = 0; i < 4; i += 1) {
    const [t, r1, r2, r3] = evs[i].tuple
    const strength = t * 10000 + r1 * 400 + r2 * 20 + r3
    score += strength * tierWeights[i]

    // Mild preference for putting high-point cards into stronger groups (likely to win)
    const ptsWeight = style === 'aggressive' ? [6, 3, 1, -2][i] : [5, 4, 2, -1][i]
    score += evs[i].points * ptsWeight
  }
  return score
}

/**
 * Force a 4-group arrangement into descending strength order (G1 >= G2 >= G3 >= G4).
 * Always places the 4-card group last (Group 4) by swapping cards if needed.
 * @param {Card[][]} rawGroups - [3, 3, 3, 4]
 * @returns {Card[][]}
 */
function repairDescending(rawGroups) {
  const groups = rawGroups.map((g) => sortCardsDesc(g))

  // Sort the first three 3-card groups descending first
  const threes = groups.slice(0, 3).sort((a, b) => compareEvaluations(evaluateGroup(b), evaluateGroup(a)))
  const g4 = groups[3]
  const ordered = [threes[0], threes[1], threes[2], g4]

  // Repeatedly bubble stronger cards up from Group 4 if G4 beats G3
  for (let guard = 0; guard < 16; guard += 1) {
    if (validateArrangement(ordered, undefined, { enforceDescending: true }).valid) {
      return ordered
    }

    // Re-sort G1..G3
    const sorted3 = ordered.slice(0, 3).sort((a, b) => compareEvaluations(evaluateGroup(b), evaluateGroup(a)))
    ordered[0] = sorted3[0]
    ordered[1] = sorted3[1]
    ordered[2] = sorted3[2]

    if (compareEvaluations(evaluateGroup(ordered[2]), evaluateGroup(ordered[3])) >= 0) {
      continue
    }

    // Find best single swap between G3 and G4 that restores or maximizes G3 >= G4
    let bestSwap = null
    let bestMargin = -Infinity
    for (let i = 0; i < 3; i += 1) {
      for (let j = 0; j < 4; j += 1) {
        const tmp = ordered[2][i]
        ordered[2][i] = ordered[3][j]
        ordered[3][j] = tmp

        const e3 = evaluateGroup(ordered[2])
        const e4 = evaluateGroup(ordered[3])
        const diff = compareEvaluations(e3, e4)
        if (diff >= 0 && diff > bestMargin) {
          bestMargin = diff
          bestSwap = [i, j]
        }

        // Revert
        ordered[3][j] = ordered[2][i]
        ordered[2][i] = tmp
      }
    }

    if (bestSwap) {
      const [i, j] = bestSwap
      const tmp = ordered[2][i]
      ordered[2][i] = ordered[3][j]
      ordered[3][j] = tmp
    } else {
      // Fallback: put highest-rank card into G3, lowest into G4
      const pool = sortCardsDesc([...ordered[2], ...ordered[3]])
      ordered[2] = pool.slice(0, 3)
      ordered[3] = pool.slice(3, 7)
    }
  }

  // Absolute fallback: sort all 13 cards descending into 3-3-3-4
  const flat = sortCardsDesc(ordered.flat())
  return [
    flat.slice(0, 3),
    flat.slice(3, 6),
    flat.slice(6, 9),
    flat.slice(9, 13),
  ]
}

/**
 * Find the strongest 3-card combo currently available in a pool.
 * @param {Card[]} pool
 * @returns {Card[] | null}
 */
function pickBestTriple(pool) {
  if (pool.length < 3) return null
  let bestCards = null
  let bestEval = null

  for (let i = 0; i < pool.length - 2; i += 1) {
    for (let j = i + 1; j < pool.length - 1; j += 1) {
      for (let k = j + 1; k < pool.length; k += 1) {
        const combo = [pool[i], pool[j], pool[k]]
        const ev = evaluateThreeCards(combo)
        if (!bestEval || compareEvaluations(ev, bestEval) > 0) {
          bestEval = ev
          bestCards = combo
        }
      }
    }
  }
  return bestCards
}

/**
 * Baseline Smart Sort for the human player.
 * Produces a clean, legal descending 3-3-3-4 arrangement without running
 * the local-swap optimizer, leaving strategic upside for manual play.
 * @param {Card[]} hand
 * @returns {Card[][]}
 */
export function smartSortHand(hand) {
  const pool = sortCardsDesc(hand)
  const groups = []

  // Group obvious high combinations first (Troy, Colour Run, Run, Colour, Pair)
  for (let g = 0; g < 3; g += 1) {
    const triple = pickBestTriple(pool)
    if (triple && evaluateThreeCards(triple).tier >= HAND_TIERS.PAIR) {
      const usedIds = new Set(triple.map((c) => c.id))
      groups.push(sortCardsDesc(triple))
      for (let i = pool.length - 1; i >= 0; i -= 1) {
        if (usedIds.has(pool[i].id)) pool.splice(i, 1)
      }
    } else {
      break
    }
  }

  while (groups.length < 3) {
    groups.push(pool.splice(0, 3))
  }
  groups.push(pool.slice(0, 4))

  return repairDescending(groups)
}

/**
 * Arrange a bot's 13-card hand using greedy combo extraction + local pairwise swap optimization.
 * @param {Card[]} hand
 * @param {BotStyle} [style]
 * @returns {Card[][]}
 */
export function arrangeBotHand(hand, style = 'balanced') {
  let bestGroups = smartSortHand(hand)
  let bestScore = scoreArrangement(bestGroups, style)

  // Also test a pure high-card-spread seed so bots consider balanced setups
  const sorted = sortCardsDesc(hand)
  const spreadSeed = repairDescending([
    sorted.slice(0, 3),
    sorted.slice(3, 6),
    sorted.slice(6, 9),
    sorted.slice(9, 13),
  ])
  const spreadScore = scoreArrangement(spreadSeed, style)
  if (spreadScore > bestScore && validateArrangement(spreadSeed, undefined, { enforceDescending: true }).valid) {
    bestGroups = spreadSeed
    bestScore = spreadScore
  }

  // Local pairwise hill-climb (very fast: <1ms)
  const current = bestGroups.map((g) => g.slice())
  let improved = true
  let passes = 0

  while (improved && passes < 6) {
    improved = false
    passes += 1

    for (let g1 = 0; g1 < 4; g1 += 1) {
      for (let g2 = g1 + 1; g2 < 4; g2 += 1) {
        for (let i = 0; i < current[g1].length; i += 1) {
          for (let j = 0; j < current[g2].length; j += 1) {
            const tmp = current[g1][i]
            current[g1][i] = current[g2][j]
            current[g2][j] = tmp

            if (validateArrangement(current, undefined, { enforceDescending: true }).valid) {
              const s = scoreArrangement(current, style)
              if (s > bestScore + 1e-6) {
                bestScore = s
                bestGroups = current.map((g) => sortCardsDesc(g))
                improved = true
                continue
              }
            }

            // Revert swap
            current[g2][j] = current[g1][i]
            current[g1][i] = tmp
          }
        }
      }
    }
  }

  return bestGroups
}
