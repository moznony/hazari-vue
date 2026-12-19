import http from 'node:http'
import { WebSocketServer } from 'ws'
import { generateRoomCode } from '../src/game/deck.js'
import { HazariRoomCore } from './room-core.js'

const PORT = Number(process.env.PORT || 8787)
const ROOM_TTL_MS = 2 * 60 * 60 * 1000 // 2 hours idle TTL

/** @type {Map<string, { room: HazariRoomCore, sockets: Map<number, import('ws').WebSocket> }>} */
const rooms = new Map()

function send(ws, payload) {
  if (ws && ws.readyState === 1) {
    ws.send(JSON.stringify(payload))
  }
}

function broadcastRoom(entry) {
  for (const [seat, ws] of entry.sockets.entries()) {
    send(ws, entry.room.projectForSeat(seat))
  }
}

function createUniqueCode() {
  for (let i = 0; i < 20; i += 1) {
    const code = generateRoomCode(6)
    if (!rooms.has(code)) return code
  }
  return generateRoomCode(7)
}

// Periodic idle TTL cleanup
const cleanupInterval = setInterval(() => {
  const now = Date.now()
  for (const [code, entry] of rooms.entries()) {
    if (!entry.room.hasConnectedHumans() && now - entry.room.lastActivityAt > ROOM_TTL_MS) {
      rooms.delete(code)
    }
  }
}, 5 * 60 * 1000)
cleanupInterval.unref?.()

const server = http.createServer((req, res) => {
  res.setHeader('Content-Type', 'application/json')
  res.setHeader('Access-Control-Allow-Origin', '*')
  if (req.url === '/health') {
    res.end(JSON.stringify({ ok: true, activeRooms: rooms.size }))
    return
  }
  res.statusCode = 404
  res.end(JSON.stringify({ error: 'Not found' }))
})

const wss = new WebSocketServer({ server })

wss.on('connection', (ws) => {
  /** @type {{ code: string, seat: number } | null} */
  let session = null

  ws.on('message', (raw) => {
    let msg
    try {
      msg = JSON.parse(String(raw))
    } catch {
      send(ws, { type: 'ERROR', message: 'Invalid JSON payload.' })
      return
    }

    if (msg.type === 'CREATE_ROOM') {
      const code = createUniqueCode()
      const room = new HazariRoomCore(code)
      const res = room.initHost({
        name: msg.name,
        maxHumans: msg.maxHumans,
        targetScore: msg.targetScore,
      })
      const sockets = new Map([[res.seat, ws]])
      rooms.set(code, { room, sockets })
      session = { code, seat: res.seat }
      send(ws, { type: 'JOINED', code, seat: res.seat, token: res.token, reconnected: false })
      broadcastRoom(rooms.get(code))
      return
    }

    if (msg.type === 'JOIN_ROOM') {
      const code = String(msg.code || '').trim().toUpperCase()
      const entry = rooms.get(code)
      if (!entry) {
        send(ws, { type: 'ROOM_NOT_FOUND', code, message: `Room ${code} was not found or expired.` })
        return
      }
      const res = entry.room.join({ name: msg.name, token: msg.token })
      if (!res.ok) {
        send(ws, { type: res.code || 'ERROR', ...res, code })
        return
      }
      entry.sockets.set(res.seat, ws)
      session = { code, seat: res.seat }
      send(ws, { type: 'JOINED', code, seat: res.seat, token: res.token, reconnected: res.reconnected })
      broadcastRoom(entry)
      return
    }

    if (!session) {
      send(ws, { type: 'ERROR', message: 'Join or create a room first.' })
      return
    }

    const entry = rooms.get(session.code)
    if (!entry) {
      send(ws, { type: 'ROOM_NOT_FOUND', message: 'Room expired.' })
      return
    }

    if (msg.type === 'SET_MAX_HUMANS') {
      const res = entry.room.updateMaxHumans(session.seat, msg.maxHumans)
      if (!res.ok) send(ws, { type: 'ERROR', message: res.message })
      else broadcastRoom(entry)
      return
    }

    if (msg.type === 'START_GAME') {
      const res = entry.room.startGame(session.seat)
      if (!res.ok) send(ws, { type: 'ERROR', message: res.message })
      else broadcastRoom(entry)
      return
    }

    if (msg.type === 'SUBMIT_HAND') {
      const res = entry.room.submitHand(session.seat, msg.groups)
      if (!res.ok) {
        send(ws, { type: 'SUBMIT_ERROR', errors: res.errors || ['Invalid hand.'] })
      } else {
        broadcastRoom(entry)
      }
      return
    }

    if (msg.type === 'AUTO_PLAY_SEAT') {
      const res = entry.room.autoPlayDisconnectedSeat(session.seat, Number(msg.targetSeat))
      if (!res.ok) send(ws, { type: 'ERROR', message: res.message })
      else broadcastRoom(entry)
      return
    }

    if (msg.type === 'NEXT_DEAL') {
      const res = entry.room.nextDeal(session.seat)
      if (!res.ok) send(ws, { type: 'ERROR', message: res.message })
      else broadcastRoom(entry)
      return
    }

    if (msg.type === 'REMATCH') {
      const res = entry.room.rematch(session.seat)
      if (!res.ok) send(ws, { type: 'ERROR', message: res.message })
      else broadcastRoom(entry)
      return
    }

    if (msg.type === 'CHAT_MESSAGE') {
      const res = entry.room.addChatMessage(session.seat, msg.text)
      if (!res.ok) send(ws, { type: 'ERROR', message: res.message })
      else broadcastRoom(entry)
      return
    }
  })

  ws.on('close', () => {
    if (!session) return
    const entry = rooms.get(session.code)
    if (!entry) return
    if (entry.sockets.get(session.seat) === ws) {
      entry.sockets.delete(session.seat)
      entry.room.markDisconnected(session.seat)
      broadcastRoom(entry)
    }
  })
})

server.listen(PORT, '0.0.0.0', () => {
  console.log(`Hazari room WebSocket server listening on ws://0.0.0.0:${PORT}`)
})
