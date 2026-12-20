import { describe, expect, it } from 'vitest'
import { createDeck, dealFourHands, generateRoomCode, ROOM_CODE_ALPHABET } from './deck.js'
import { compareEvaluations, evaluateGroup, evaluateThreeCards, HAND_TIERS } from './evaluator.js'
import { checkMatchWinner, DEAL_TOTAL_POINTS, resolveDeal, resolveTrick, validateArrangement } from './rules.js'
import { arrangeBotHand, smartSortHand } from './ai.js'
import { BOT_PROFILES, createMatchState, pickRandomBots, projectStateForSeat, startNewDeal, submitArrangement } from './engine.js'

const c = (rank, suit) => {
  const labels = { 10: '10', 11: 'J', 12: 'Q', 13: 'K', 14: 'A' }
  const label = labels[rank] || String(rank)
  return { id: `${label}${suit}`, suit, rank, label, points: rank >= 10 ? 10 : 5 }
}

describe('deck', () => {
  it('creates a standard 52-card deck summing to 360 points', () => {
    const deck = createDeck()
    expect(deck).toHaveLength(52)
    expect(new Set(deck.map((x) => x.id)).size).toBe(52)
    expect(deck.reduce((s, x) => s + x.points, 0)).toBe(DEAL_TOTAL_POINTS)
  })

  it('deals 4 disjoint hands of 13 cards each', () => {
    const hands = dealFourHands()
    expect(hands).toHaveLength(4)
    hands.forEach((h) => expect(h).toHaveLength(13))
    const allIds = hands.flat().map((x) => x.id)
    expect(new Set(allIds).size).toBe(52)
  })

  it('generates unambiguous 6-char room codes', () => {
    for (let i = 0; i < 20; i += 1) {
      const code = generateRoomCode(6)
      expect(code).toHaveLength(6)
      for (const ch of code) {
        expect(ROOM_CODE_ALPHABET.includes(ch)).toBe(true)
      }
      expect(code).not.toMatch(/[0O1I]/)
    }
  })
})

describe('evaluator', () => {
  it('orders hand tiers strictly Troy > Colour Run > Run > Colour > Pair > Indi', () => {
    const troy = evaluateThreeCards([c(2, 'S'), c(2, 'H'), c(2, 'D')])
    const colourRun = evaluateThreeCards([c(4, 'C'), c(3, 'C'), c(2, 'C')])
    const run = evaluateThreeCards([c(14, 'S'), c(13, 'H'), c(12, 'D')])
    const colour = evaluateThreeCards([c(14, 'H'), c(10, 'H'), c(5, 'H')])
    const pair = evaluateThreeCards([c(14, 'S'), c(14, 'H'), c(13, 'D')])
    const indi = evaluateThreeCards([c(14, 'S'), c(12, 'H'), c(9, 'D')])

    expect(troy.tier).toBe(HAND_TIERS.TROY)
    expect(compareEvaluations(troy, colourRun)).toBeGreaterThan(0)
    expect(compareEvaluations(colourRun, run)).toBeGreaterThan(0)
    expect(compareEvaluations(run, colour)).toBeGreaterThan(0)
    expect(compareEvaluations(colour, pair)).toBeGreaterThan(0)
    expect(compareEvaluations(pair, indi)).toBeGreaterThan(0)
  })

  it('ranks A-K-Q > A-2-3 > K-Q-J > ... > 4-3-2 for Runs and Colour Runs', () => {
    const akq = evaluateThreeCards([c(14, 'S'), c(13, 'H'), c(12, 'D')])
    const a23 = evaluateThreeCards([c(14, 'S'), c(2, 'H'), c(3, 'D')])
    const kqj = evaluateThreeCards([c(13, 'S'), c(12, 'H'), c(11, 'D')])
    const low = evaluateThreeCards([c(4, 'S'), c(3, 'H'), c(2, 'D')])

    expect(akq.detail).toBe('A-K-Q')
    expect(a23.detail).toBe('A-2-3')
    expect(compareEvaluations(akq, a23)).toBeGreaterThan(0)
    expect(compareEvaluations(a23, kqj)).toBeGreaterThan(0)
    expect(compareEvaluations(kqj, low)).toBeGreaterThan(0)

    // Non-wrapping: K-A-2 must NOT be a run
    const ka2 = evaluateThreeCards([c(13, 'S'), c(14, 'H'), c(2, 'D')])
    expect(ka2.tier).toBe(HAND_TIERS.INDI)
  })

  it('selects best 3-of-4 subset for Group 4 while summing all 4 cards points', () => {
    const g4 = [c(9, 'S'), c(9, 'H'), c(14, 'D'), c(2, 'C')]
    const ev = evaluateGroup(g4)
    expect(ev.tier).toBe(HAND_TIERS.PAIR)
    expect(ev.activeCardIds).toContain('9S')
    expect(ev.activeCardIds).toContain('9H')
    expect(ev.activeCardIds).toContain('AD')
    expect(ev.activeCardIds).not.toContain('2C')
    // 5 + 5 + 10 + 5 = 25 (all 4 cards count)
    expect(ev.points).toBe(25)
  })
})

describe('rules & tie-breaking', () => {
  it('enforces descending 3-3-3-4 order by default and allows opt-out for free-order variants', () => {
    const unordered = [
      [c(2, 'S'), c(4, 'H'), c(7, 'D')],
      [c(14, 'S'), c(14, 'H'), c(14, 'D')],
      [c(8, 'C'), c(8, 'D'), c(3, 'S')],
      [c(5, 'S'), c(6, 'H'), c(9, 'D'), c(10, 'C')],
    ]
    // Classic Hazari default: strongest group must be played first (G1 >= G2 >= G3 >= G4)
    const strictCheck = validateArrangement(unordered)
    expect(strictCheck.valid).toBe(false)
    expect(strictCheck.invalidLinks[0]).toBe(true)

    // Optional free-order variant remains supported when opted out
    expect(validateArrangement(unordered, undefined, { enforceDescending: false }).valid).toBe(true)
  })

  it('splits exact trick ties evenly with remainder to lead seat order', () => {
    const trick = resolveTrick(
      [
        [c(14, 'S'), c(10, 'H'), c(5, 'D')], // 25
        [c(14, 'C'), c(10, 'D'), c(5, 'S')], // 25 (tie)
        [c(9, 'S'), c(8, 'H'), c(2, 'D')],   // 15
        [c(7, 'C'), c(6, 'D'), c(3, 'H')],   // 15
      ],
      1
    )
    expect(trick.isTie).toBe(true)
    expect(trick.trickPoints).toBe(80)
    expect(trick.pointsAwarded).toEqual([40, 40, 0, 0])

    // Odd trick points check (75 split across 2 winners -> 38 to lead seat, 37 to next)
    const oddTie = resolveTrick(
      [
        [c(14, 'S'), c(10, 'H'), c(2, 'D')], // 25
        [c(14, 'C'), c(10, 'D'), c(2, 'S')], // 25
        [c(9, 'S'), c(8, 'H'), c(2, 'C')],   // 15
        [c(7, 'C'), c(6, 'D'), c(3, 'H'), c(4, 'S')], // 20
      ],
      1
    )
    expect(oddTie.trickPoints).toBe(85)
    expect(oddTie.pointsAwarded[1]).toBe(43)
    expect(oddTie.pointsAwarded[0]).toBe(42)
    expect(oddTie.pointsAwarded.reduce((a, b) => a + b, 0)).toBe(85)
  })

  it('handles 1000-pt winners and Sudden Death ties after a full deal', () => {
    expect(checkMatchWinner([980, 990, 950, 900])).toEqual({
      winnerSeat: null,
      tiedTopSeats: [],
      isSuddenDeath: false,
    })

    expect(checkMatchWinner([1010, 1045, 950, 900])).toEqual({
      winnerSeat: 1,
      tiedTopSeats: [1],
      isSuddenDeath: false,
    })

    expect(checkMatchWinner([1020, 1020, 990, 880])).toEqual({
      winnerSeat: null,
      tiedTopSeats: [0, 1],
      isSuddenDeath: true,
    })
  })
})

describe('ai, smart sort & engine', () => {
  it('always produces legal 3-3-3-4 arrangements across 30 random deals', () => {
    for (let d = 0; d < 30; d += 1) {
      const hands = dealFourHands()
      const smart = smartSortHand(hands[0])
      expect(validateArrangement(smart, hands[0], { enforceDescending: true }).valid).toBe(true)

      const botAgg = arrangeBotHand(hands[1], 'aggressive')
      expect(validateArrangement(botAgg, hands[1], { enforceDescending: true }).valid).toBe(true)

      const botBal = arrangeBotHand(hands[2], 'balanced')
      expect(validateArrangement(botBal, hands[2], { enforceDescending: true }).valid).toBe(true)

      const bot4 = arrangeBotHand(hands[3], 'balanced')
      const resolved = resolveDeal([smart, botAgg, botBal, bot4], d % 4)
      expect(resolved.totalPoints).toBe(DEAL_TOTAL_POINTS)
    }
  })

  it('deals hands in genuine unsorted random order', () => {
    let sawUnsorted = false
    for (let i = 0; i < 10; i += 1) {
      const state = createMatchState([
        { name: 'Alice', isBot: false },
        { name: 'Bot 1', isBot: true },
        { name: 'Bot 2', isBot: true },
        { name: 'Bot 3', isBot: true },
      ])
      startNewDeal(state)
      const ranks = state.hands[0].map((card) => card.rank)
      for (let j = 1; j < ranks.length; j += 1) {
        if (ranks[j] > ranks[j - 1]) {
          sawUnsorted = true
          break
        }
      }
      if (sawUnsorted) break
    }
    expect(sawUnsorted).toBe(true)
  })

  it('excludes Kabir and Meera, includes new roster, and rotates bots', () => {
    const names = BOT_PROFILES.map((b) => b.name)
    expect(names.some((n) => /Kabir|Meera/i.test(n))).toBe(false)
    expect(names.some((n) => /\(Bot\)/i.test(n))).toBe(false)
    for (const expected of [
      'Pansy',
      'Pooja',
      'Helina',
      'Gemsri',
      'Songina',
      'MithiNarzary',
      'Ollee',
      'Monalisha',
      'SandriMwkhang',
      'Fuji',
      'Jennifer',
      'Alari',
      'Leena',
    ]) {
      expect(names).toContain(expected)
    }

    const round1 = pickRandomBots(3, [])
    expect(round1).toHaveLength(3)
    expect(new Set(round1.map((b) => b.name)).size).toBe(3)

    const round2 = pickRandomBots(3, round1.map((b) => b.name))
    expect(round2).toHaveLength(3)
    for (const bot of round2) {
      expect(round1.map((b) => b.name)).not.toContain(bot.name)
    }
  })

  it('hides opponents hands during arranging and resolves cleanly when all submit', () => {
    const state = createMatchState([
      { name: 'Alice', isBot: false },
      { name: BOT_PROFILES[0].name, isBot: true, botStyle: BOT_PROFILES[0].botStyle },
      { name: BOT_PROFILES[1].name, isBot: true, botStyle: BOT_PROFILES[1].botStyle },
      { name: BOT_PROFILES[2].name, isBot: true, botStyle: BOT_PROFILES[2].botStyle },
    ])
    startNewDeal(state)

    const view = projectStateForSeat(state, 0)
    expect(view.myHand).toHaveLength(13)
    expect(view.lastDeal).toBeNull()
    expect(view).not.toHaveProperty('hands')
    expect(view).not.toHaveProperty('arrangements')

    const res = submitArrangement(state, 0, smartSortHand(state.hands[0]))
    expect(res.ok).toBe(true)
    expect(res.dealResolved).toBe(true)
    expect(state.phase).toBe('revealing')
    expect(state.lastDeal.totalPoints).toBe(DEAL_TOTAL_POINTS)
  })
})
