import { generateRoomCode } from '../../src/game/deck.js'
import { HazariRoomCore } from '../../server/room-core.js'

const ROOM_TTL_MS = 2 * 60 * 60 * 1000 // 2 hours
const STORAGE_KEY = 'room_snapshot_v1'

/**
 * Cloudflare Durable Object: single-threaded authoritative actor per Hazari room.
 * Persists room snapshots to Durable Object storage so rooms survive evictions
 * and mobile app switches (e.g. minimizing to share the invite link on WhatsApp).
 */
export class HazariRoomDO {
  constructor(state) {
    this.state = state
    /** @type {HazariRoomCore | null} */
    this.room = null
    this.loaded = false
    /** @type {Map<number, WebSocket>} */
    this.sockets = new Map()
  }

  async ensureLoaded() {
    if (this.loaded) return
    this.loaded = true
    const saved = await this.state.storage.get(STORAGE_KEY)
    if (saved && saved.code) {
      this.room = HazariRoomCore.fromSnapshot(saved)
    }
  }

  async persist() {
    if (!this.room) return
    await this.state.storage.put(STORAGE_KEY, this.room.toSnapshot())
  }

  broadcast() {
    if (!this.room) return
    for (const [seat, ws] of this.sockets.entries()) {
      try {
        ws.send(JSON.stringify(this.room.projectForSeat(seat)))
      } catch {
        this.sockets.delete(seat)
      }
    }
  }

  async scheduleCleanup() {
    await this.state.storage.setAlarm(Date.now() + ROOM_TTL_MS)
  }

  async alarm() {
    await this.ensureLoaded()
    if (!this.room || !this.room.hasConnectedHumans()) {
      this.room = null
      this.sockets.clear()
      await this.state.storage.deleteAll()
    } else {
      await this.scheduleCleanup()
    }
  }

  async fetch(request) {
    if (request.headers.get('Upgrade') !== 'websocket') {
      return new Response('Expected WebSocket upgrade', { status: 426 })
    }

    await this.ensureLoaded()

    const url = new URL(request.url)
    const code = (url.searchParams.get('code') || '').toUpperCase()
    const pair = new WebSocketPair()
    const [client, server] = Object.values(pair)
    server.accept()

    let seat = null

    const send = (payload) => {
      try {
        server.send(JSON.stringify(payload))
      } catch {
        // Ignore closed socket
      }
    }

    server.addEventListener('message', async (event) => {
      await this.ensureLoaded()

      let msg
      try {
        msg = JSON.parse(String(event.data))
      } catch {
        send({ type: 'ERROR', message: 'Invalid JSON payload.' })
        return
      }

      if (msg.type === 'PING') {
        send({ type: 'PONG' })
        return
      }

      if (msg.type === 'CREATE_ROOM') {
        this.room = new HazariRoomCore(code || generateRoomCode(6))
        const res = this.room.initHost({
          name: msg.name,
          maxHumans: msg.maxHumans,
          targetScore: msg.targetScore,
        })
        seat = res.seat
        this.sockets.set(seat, server)
        await this.persist()
        await this.scheduleCleanup()
        send({ type: 'JOINED', code: this.room.code, seat, token: res.token, reconnected: false })
        this.broadcast()
        return
      }

      if (msg.type === 'JOIN_ROOM') {
        if (!this.room) {
          send({ type: 'ROOM_NOT_FOUND', code, message: `Room ${code} was not found or expired.` })
          return
        }
        const res = this.room.join({ name: msg.name, token: msg.token })
        if (!res.ok) {
          send({ type: res.code || 'ERROR', ...res, code: this.room.code })
          return
        }
        seat = res.seat
        this.sockets.set(seat, server)
        await this.persist()
        await this.scheduleCleanup()
        send({ type: 'JOINED', code: this.room.code, seat, token: res.token, reconnected: res.reconnected })
        this.broadcast()
        return
      }

      if (!this.room || seat === null) {
        send({ type: 'ERROR', message: 'Join or create a room first.' })
        return
      }

      if (msg.type === 'SET_MAX_HUMANS') {
        const res = this.room.updateMaxHumans(seat, msg.maxHumans)
        if (!res.ok) send({ type: 'ERROR', message: res.message })
        else {
          await this.persist()
          this.broadcast()
        }
      } else if (msg.type === 'START_GAME') {
        const res = this.room.startGame(seat)
        if (!res.ok) send({ type: 'ERROR', message: res.message })
        else {
          await this.persist()
          this.broadcast()
        }
      } else if (msg.type === 'SUBMIT_HAND') {
        const res = this.room.submitHand(seat, msg.groups)
        if (!res.ok) send({ type: 'SUBMIT_ERROR', errors: res.errors || ['Invalid hand.'] })
        else {
          await this.persist()
          this.broadcast()
        }
      } else if (msg.type === 'NEXT_DEAL') {
        const res = this.room.nextDeal(seat)
        if (!res.ok) send({ type: 'ERROR', message: res.message })
        else {
          await this.persist()
          this.broadcast()
        }
      } else if (msg.type === 'REMATCH') {
        const res = this.room.rematch(seat)
        if (!res.ok) send({ type: 'ERROR', message: res.message })
        else {
          await this.persist()
          this.broadcast()
        }
      } else if (msg.type === 'CHAT_MESSAGE') {
        const res = this.room.addChatMessage(seat, msg.text)
        if (!res.ok) send({ type: 'ERROR', message: res.message })
        else {
          await this.persist()
          this.broadcast()
        }
      }
    })

    server.addEventListener('close', async () => {
      if (this.room && seat !== null && this.sockets.get(seat) === server) {
        this.sockets.delete(seat)
        this.room.markDisconnected(seat)
        await this.persist()
        this.broadcast()
      }
    })

    return new Response(null, { status: 101, webSocket: client })
  }
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url)

    if (url.pathname === '/health') {
      return new Response(JSON.stringify({ ok: true }), {
        headers: { 'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*' },
      })
    }

    if (url.pathname === '/ws') {
      const code = (url.searchParams.get('code') || generateRoomCode(6)).toUpperCase()
      const id = env.HAZARI_ROOMS.idFromName(code)
      const stub = env.HAZARI_ROOMS.get(id)
      const forwardUrl = new URL(request.url)
      forwardUrl.searchParams.set('code', code)
      return stub.fetch(new Request(forwardUrl.toString(), request))
    }

    return new Response('Hazari Room Worker', { status: 200 })
  },
}
