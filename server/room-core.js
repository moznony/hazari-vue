import { randomInt, ROOM_CODE_ALPHABET } from '../src/game/deck.js'
import {
  createMatchState,
  projectStateForSeat,
  startNewDeal,
  submitArrangement,
} from '../src/game/engine.js'

/**
 * Generate a random UUID token (relying on Web Crypto API available in Node 20+ & Cloudflare Workers).
 * @returns {string}
 */
function createToken() {
  if (globalThis.crypto && typeof globalThis.crypto.randomUUID === 'function') {
    return globalThis.crypto.randomUUID()
  }
  let out = ''
  for (let i = 0; i < 32; i += 1) {
    out += ROOM_CODE_ALPHABET[randomInt(ROOM_CODE_ALPHABET.length)]
  }
  return out
}

/**
 * Framework-free authoritative room state machine for real human friends ONLY (no bots).
 * Supports 2, 3, or 4 friends (each dealt 13 random cards; leftover cards stay undealt).
 * Runs identically inside Node `ws` server AND Cloudflare Durable Objects.
 */
export class HazariRoomCore {
  /**
   * @param {string} code
   */
  constructor(code) {
    this.code = code.toUpperCase()
    this.createdAt = Date.now()
    this.lastActivityAt = Date.now()
    this.maxHumans = 4
    this.targetScore = 1000
    this.status = 'lobby' // 'lobby' | 'playing'
    this.hostSeat = 0
    /** @type {Array<{ seat: number, name: string, token: string, connected: boolean }>} */
    this.humans = []
    /** @type {Array<{ id: string, seat: number | null, sender: string, text: string, kind: 'chat' | 'system', time: number }>} */
    this.messages = []
    this.match = null
  }

  touch() {
    this.lastActivityAt = Date.now()
  }

  /**
   * Serialize room state cleanly for Durable Object storage persistence.
   */
  toSnapshot() {
    return {
      code: this.code,
      createdAt: this.createdAt,
      lastActivityAt: this.lastActivityAt,
      maxHumans: this.maxHumans,
      targetScore: this.targetScore,
      status: this.status,
      hostSeat: this.hostSeat,
      humans: this.humans,
      messages: this.messages,
      match: this.match,
    }
  }

  /**
   * Restore a persisted room snapshot cleanly.
   * @param {ReturnType<HazariRoomCore['toSnapshot']>} data
   */
  static fromSnapshot(data) {
    const room = new HazariRoomCore(data.code)
    room.createdAt = data.createdAt || Date.now()
    room.lastActivityAt = data.lastActivityAt || Date.now()
    room.maxHumans = data.maxHumans || 4
    room.targetScore = data.targetScore || 1000
    room.status = data.status || 'lobby'
    room.hostSeat = data.hostSeat ?? 0
    room.humans = Array.isArray(data.humans) ? data.humans : []
    room.messages = Array.isArray(data.messages) ? data.messages : []
    room.match = data.match || null
    return room
  }

  isEmpty() {
    return this.humans.length === 0
  }

  hasConnectedHumans() {
    return this.humans.some((h) => h.connected)
  }

  addSystemMessage(text) {
    this.messages.push({
      id: createToken(),
      seat: null,
      sender: 'Table',
      text: String(text).slice(0, 200),
      kind: 'system',
      time: Date.now(),
    })
    if (this.messages.length > 100) {
      this.messages = this.messages.slice(-100)
    }
  }

  /**
   * Append a sanitized chat message from a seated player.
   * @param {number} seat
   * @param {string} rawText
   */
  addChatMessage(seat, rawText) {
    this.touch()
    const human = this.humans.find((h) => h.seat === seat)
    if (!human) return { ok: false, message: 'Only players in the room can chat.' }
    const text = String(rawText || '').trim().slice(0, 280)
    if (!text) return { ok: false, message: 'Message cannot be empty.' }

    this.messages.push({
      id: createToken(),
      seat,
      sender: human.name,
      text,
      kind: 'chat',
      time: Date.now(),
    })
    if (this.messages.length > 100) {
      this.messages = this.messages.slice(-100)
    }
    return { ok: true }
  }

  /**
   * Create/initialize this room with the host.
   * @param {{ name: string, maxHumans?: number, targetScore?: number, token?: string }} opts
   */
  initHost(opts) {
    this.touch()
    const cleanName = String(opts.name || 'Host').trim().slice(0, 24) || 'Host'
    const cap = Math.min(4, Math.max(2, Number(opts.maxHumans) || 4))
    const target = [500, 1000, 1500].includes(Number(opts.targetScore))
      ? Number(opts.targetScore)
      : 1000

    this.maxHumans = cap
    this.targetScore = target
    this.hostSeat = 0

    const token = typeof opts.token === 'string' && opts.token.length >= 8 ? opts.token : createToken()
    this.humans = [{ seat: 0, name: cleanName, token, connected: true }]
    this.addSystemMessage(`${cleanName} created room ${this.code} (${cap} players).`)
    return { ok: true, seat: 0, token }
  }

  /**
   * Join or reconnect a human player.
   * Atomically enforces `maxHumans` and returns ROOM_FULL when capped.
   * @param {{ name?: string, token?: string }} opts
   */
  join(opts) {
    this.touch()

    // Reconnect existing seat by token
    if (opts.token) {
      const existing = this.humans.find((h) => h.token === opts.token)
      if (existing) {
        existing.connected = true
        if (this.match && this.match.players[existing.seat]) {
          this.match.players[existing.seat].connected = true
        }
        if (opts.name && String(opts.name).trim()) {
          const clean = String(opts.name).trim().slice(0, 24)
          existing.name = clean
          if (this.match && this.match.players[existing.seat]) {
            this.match.players[existing.seat].name = clean
          }
        }
        return { ok: true, seat: existing.seat, token: existing.token, reconnected: true }
      }
    }

    if (this.status !== 'lobby') {
      return {
        ok: false,
        code: 'ROOM_STARTED',
        message: 'This game is already in progress.',
        maxHumans: this.maxHumans,
        occupiedHumans: this.humans.length,
      }
    }

    if (this.humans.length >= this.maxHumans) {
      return {
        ok: false,
        code: 'ROOM_FULL',
        message: `This room is full (${this.humans.length}/${this.maxHumans}).`,
        maxHumans: this.maxHumans,
        occupiedHumans: this.humans.length,
      }
    }

    const usedSeats = new Set(this.humans.map((h) => h.seat))
    let seat = 0
    while (usedSeats.has(seat) && seat < this.maxHumans) seat += 1

    const cleanName = String(opts.name || `Player ${seat + 1}`).trim().slice(0, 24) || `Player ${seat + 1}`
    const token = createToken()
    this.humans.push({ seat, name: cleanName, token, connected: true })
    this.addSystemMessage(`${cleanName} joined the room.`)
    return { ok: true, seat, token, reconnected: false }
  }

  markDisconnected(seat) {
    this.touch()
    const human = this.humans.find((h) => h.seat === seat)
    if (!human) return
    human.connected = false
    if (this.match && this.match.players[seat]) {
      this.match.players[seat].connected = false
    }
  }

  updateMaxHumans(seat, nextMax) {
    this.touch()
    if (seat !== this.hostSeat) return { ok: false, message: 'Only the host can change room size.' }
    if (this.status !== 'lobby') return { ok: false, message: 'Game has already started.' }
    const cap = Math.min(4, Math.max(2, Number(nextMax) || 4))
    if (cap < this.humans.length) {
      return { ok: false, message: `Already have ${this.humans.length} players in the room.` }
    }
    this.maxHumans = cap
    return { ok: true }
  }

  /**
   * Start a human-only game (requires at least 2 real friends; zero bots added).
   */
  startGame(seat) {
    this.touch()
    if (seat !== this.hostSeat) return { ok: false, message: 'Only the host can start the game.' }
    if (this.humans.length < 2) {
      return { ok: false, message: 'Wait for at least 2 friends to join before dealing.' }
    }

    const orderedHumans = this.humans.slice().sort((a, b) => a.seat - b.seat)
    // Re-index human seats densely (0..N-1) so match arrays align cleanly
    const seats = orderedHumans.map((h, idx) => {
      h.seat = idx
      return { name: h.name, isBot: false }
    })
    this.hostSeat = orderedHumans.find((h) => h.seat === 0)?.seat ?? 0

    this.match = createMatchState(seats, { targetScore: this.targetScore })
    for (const h of orderedHumans) {
      this.match.players[h.seat].connected = h.connected
    }
    startNewDeal(this.match)
    this.status = 'playing'
    this.addSystemMessage(`Deal 1 started (${orderedHumans.length} players, no bots).`)
    return { ok: true }
  }

  submitHand(seat, groups) {
    this.touch()
    if (!this.match) return { ok: false, errors: ['Match has not started yet.'] }
    const res = submitArrangement(this.match, seat, groups)
    if (res.ok) {
      const player = this.match.players[seat]
      if (res.dealResolved) {
        this.addSystemMessage(`Everyone locked in — Deal ${this.match.dealNumber} is ready to reveal!`)
      } else if (player) {
        this.addSystemMessage(`${player.name} locked in their cards.`)
      }
    }
    return res
  }

  nextDeal(seat) {
    this.touch()
    if (seat !== this.hostSeat) return { ok: false, message: 'Only the host can advance the deal.' }
    if (!this.match || this.match.phase !== 'revealing') return { ok: false, message: 'Not ready for next deal.' }

    if (this.match.winnerSeat !== null) {
      this.match.phase = 'game_over'
      return { ok: true }
    }

    startNewDeal(this.match)
    this.addSystemMessage(`Deal ${this.match.dealNumber} dealt.`)
    return { ok: true }
  }

  rematch(seat) {
    this.touch()
    if (seat !== this.hostSeat) return { ok: false, message: 'Only the host can start a rematch.' }
    return this.startGame(seat)
  }

  /**
   * Build a safe, seat-scoped snapshot (opponents' hidden hands NEVER included).
   * @param {number} viewerSeat
   */
  projectForSeat(viewerSeat) {
    const lobbySeats = []
    for (let i = 0; i < this.maxHumans; i += 1) {
      const human = this.humans.find((h) => h.seat === i)
      if (human) {
        lobbySeats.push({
          seat: i,
          type: 'human',
          name: human.name,
          connected: human.connected,
          isHost: i === this.hostSeat,
        })
      } else {
        lobbySeats.push({
          seat: i,
          type: 'open',
          name: 'Waiting for friend...',
          connected: false,
          isHost: false,
        })
      }
    }

    return {
      type: 'ROOM_STATE',
      code: this.code,
      status: this.status,
      maxHumans: this.maxHumans,
      occupiedHumans: this.humans.length,
      targetScore: this.targetScore,
      hostSeat: this.hostSeat,
      viewerSeat,
      lobbySeats,
      messages: this.messages,
      match: this.match ? projectStateForSeat(this.match, viewerSeat) : null,
    }
  }
}
