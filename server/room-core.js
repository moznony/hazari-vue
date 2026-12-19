import { randomInt, ROOM_CODE_ALPHABET } from '../src/game/deck.js'
import { arrangeBotHand } from '../src/game/ai.js'
import {
  BOT_PROFILES,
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
 * Framework-free authoritative room state machine.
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

  touch() {
    this.lastActivityAt = Date.now()
  }

  isEmpty() {
    return this.humans.length === 0
  }

  hasConnectedHumans() {
    return this.humans.some((h) => h.connected)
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
    this.addSystemMessage(`${cleanName} created room ${this.code}.`)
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
        message: `This table is full (${this.humans.length}/${this.maxHumans}).`,
        maxHumans: this.maxHumans,
        occupiedHumans: this.humans.length,
      }
    }

    const usedSeats = new Set(this.humans.map((h) => h.seat))
    let seat = 0
    while (usedSeats.has(seat) && seat < 4) seat += 1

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
    if (seat !== this.hostSeat) return { ok: false, message: 'Only the host can change table size.' }
    if (this.status !== 'lobby') return { ok: false, message: 'Game has already started.' }
    const cap = Math.min(4, Math.max(2, Number(nextMax) || 4))
    if (cap < this.humans.length) {
      return { ok: false, message: `Already have ${this.humans.length} players in the lobby.` }
    }
    this.maxHumans = cap
    return { ok: true }
  }

  startGame(seat) {
    this.touch()
    if (seat !== this.hostSeat) return { ok: false, message: 'Only the host can start the game.' }
    if (this.humans.length === 0) return { ok: false, message: 'No players in room.' }

    let botIdx = 0
    const seats = []
    for (let i = 0; i < 4; i += 1) {
      const human = this.humans.find((h) => h.seat === i)
      if (human) {
        seats.push({ name: human.name, isBot: false })
      } else {
        const profile = BOT_PROFILES[botIdx % BOT_PROFILES.length]
        botIdx += 1
        seats.push({
          name: profile.name,
          isBot: true,
          botStyle: profile.botStyle,
        })
      }
    }

    this.match = createMatchState(seats, { targetScore: this.targetScore })
    for (const h of this.humans) {
      this.match.players[h.seat].connected = h.connected
    }
    startNewDeal(this.match)
    this.status = 'playing'
    this.addSystemMessage(`Deal 1 started (${this.humans.length} human${this.humans.length === 1 ? '' : 's'} + ${4 - this.humans.length} bot${4 - this.humans.length === 1 ? '' : 's'}).`)
    return { ok: true }
  }

  submitHand(seat, groups) {
    this.touch()
    if (!this.match) return { ok: false, errors: ['Match has not started yet.'] }
    const res = submitArrangement(this.match, seat, groups)
    if (res.ok) {
      const player = this.match.players[seat]
      if (res.dealResolved) {
        this.addSystemMessage(`All 4 players locked in — Deal ${this.match.dealNumber} revealed!`)
      } else if (player) {
        this.addSystemMessage(`${player.name} locked in their cards.`)
      }
    }
    return res
  }

  /**
   * Allow the host to replace a disconnected player's remaining turn with a bot move
   * so the rest of the room isn't stalled.
   */
  autoPlayDisconnectedSeat(callerSeat, targetSeat) {
    this.touch()
    if (callerSeat !== this.hostSeat) return { ok: false, message: 'Only the host can do this.' }
    if (!this.match || this.match.phase !== 'arranging') return { ok: false, message: 'Not arranging.' }
    const player = this.match.players[targetSeat]
    if (!player || player.isBot || player.connected || player.ready) {
      return { ok: false, message: 'Seat cannot be auto-played.' }
    }
    const groups = arrangeBotHand(this.match.hands[targetSeat], 'balanced')
    return submitArrangement(this.match, targetSeat, groups)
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
    return { ok: true }
  }

  rematch(seat) {
    this.touch()
    if (seat !== this.hostSeat) return { ok: false, message: 'Only the host can start a rematch.' }
    if (!this.match) return this.startGame(seat)
    return this.startGame(seat)
  }

  /**
   * Build a safe, seat-scoped snapshot (opponents' hidden hands NEVER included).
   * @param {number} viewerSeat
   */
  projectForSeat(viewerSeat) {
    const lobbySeats = []
    for (let i = 0; i < 4; i += 1) {
      const human = this.humans.find((h) => h.seat === i)
      if (human) {
        lobbySeats.push({
          seat: i,
          type: 'human',
          name: human.name,
          connected: human.connected,
          isHost: i === this.hostSeat,
        })
      } else if (i < this.maxHumans) {
        lobbySeats.push({
          seat: i,
          type: 'open',
          name: 'Waiting for friend...',
          connected: false,
          isHost: false,
        })
      } else {
        lobbySeats.push({
          seat: i,
          type: 'bot',
          name: 'Bot (Auto-fill)',
          connected: true,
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
