/**
 * @typedef {'S' | 'H' | 'D' | 'C'} Suit
 * @typedef {{ id: string, suit: Suit, rank: number, label: string, points: number }} Card
 */

export const SUITS = /** @type {const} */ (['S', 'H', 'D', 'C'])

export const SUIT_SYMBOLS = {
  S: '♠',
  H: '♥',
  D: '♦',
  C: '♣',
}

export const RANK_LABELS = {
  2: '2',
  3: '3',
  4: '4',
  5: '5',
  6: '6',
  7: '7',
  8: '8',
  9: '9',
  10: '10',
  11: 'J',
  12: 'Q',
  13: 'K',
  14: 'A',
}

export const ROOM_CODE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'

/**
 * Unbiased random integer in [0, maxExclusive) using rejection sampling
 * backed by crypto.getRandomValues (with globalThis.crypto fallback check).
 * @param {number} maxExclusive
 * @returns {number}
 */
export function randomInt(maxExclusive) {
  if (!Number.isInteger(maxExclusive) || maxExclusive <= 0) {
    throw new RangeError('maxExclusive must be a positive integer')
  }
  if (maxExclusive === 1) return 0

  const cryptoApi = globalThis.crypto
  if (!cryptoApi || typeof cryptoApi.getRandomValues !== 'function') {
    throw new Error('Secure crypto.getRandomValues API is unavailable')
  }

  const maxUint32 = 0x100000000
  const limit = Math.floor(maxUint32 / maxExclusive) * maxExclusive
  const buffer = new Uint32Array(1)

  while (true) {
    cryptoApi.getRandomValues(buffer)
    const value = buffer[0]
    if (value < limit) {
      return value % maxExclusive
    }
  }
}

/**
 * Create a fresh standard 52-card Hazari deck (no jokers).
 * @returns {Card[]}
 */
export function createDeck() {
  /** @type {Card[]} */
  const deck = []
  for (const suit of SUITS) {
    for (let rank = 2; rank <= 14; rank += 1) {
      const label = RANK_LABELS[rank]
      deck.push({
        id: `${label}${suit}`,
        suit,
        rank,
        label,
        points: rank >= 10 ? 10 : 5,
      })
    }
  }
  return deck
}

/**
 * Fisher-Yates shuffle returning a new shuffled array.
 * @template T
 * @param {T[]} items
 * @param {(maxExclusive: number) => number} [rng]
 * @returns {T[]}
 */
export function shuffle(items, rng = randomInt) {
  const copy = items.slice()
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = rng(i + 1)
    const tmp = copy[i]
    copy[i] = copy[j]
    copy[j] = tmp
  }
  return copy
}

/**
 * Deal 13 random cards each to `playerCount` players (2 to 4) from a shuffled 52-card deck.
 * Any remaining cards stay undealt in the deck (no bots required).
 * @param {number} playerCount
 * @param {(maxExclusive: number) => number} [rng]
 * @returns {Card[][]}
 */
export function dealHands(playerCount = 4, rng = randomInt) {
  if (!Number.isInteger(playerCount) || playerCount < 2 || playerCount > 4) {
    throw new RangeError('playerCount must be between 2 and 4')
  }
  const shuffled = shuffle(createDeck(), rng)
  /** @type {Card[][]} */
  const hands = Array.from({ length: playerCount }, () => [])
  const totalToDeal = playerCount * 13
  for (let i = 0; i < totalToDeal; i += 1) {
    hands[i % playerCount].push(shuffled[i])
  }
  return hands
}

/**
 * Deal 52 cards evenly into 4 hands of 13 cards each.
 * @param {(maxExclusive: number) => number} [rng]
 * @returns {Card[][]}
 */
export function dealFourHands(rng = randomInt) {
  return dealHands(4, rng)
}

/**
 * Generate an unambiguous short room invite code (excludes 0, O, 1, I).
 * @param {number} [length]
 * @returns {string}
 */
export function generateRoomCode(length = 6) {
  let code = ''
  for (let i = 0; i < length; i += 1) {
    code += ROOM_CODE_ALPHABET[randomInt(ROOM_CODE_ALPHABET.length)]
  }
  return code
}

/**
 * Sort cards neatly by rank descending, then suit order.
 * @param {Card[]} cards
 * @returns {Card[]}
 */
export function sortCardsDesc(cards) {
  const suitOrder = { S: 0, H: 1, D: 2, C: 3 }
  return cards.slice().sort((a, b) => {
    if (b.rank !== a.rank) return b.rank - a.rank
    return suitOrder[a.suit] - suitOrder[b.suit]
  })
}
