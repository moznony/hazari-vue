import { ref, onBeforeUnmount } from 'vue'
import { generateRoomCode } from '../game/deck.js'

const TOKEN_STORE_KEY = 'hazari_room_tokens_v1'

function loadTokens() {
  try {
    const raw = localStorage.getItem(TOKEN_STORE_KEY)
    return raw ? JSON.parse(raw) : {}
  } catch {
    return {}
  }
}

function saveToken(code, token) {
  try {
    const map = loadTokens()
    map[code.toUpperCase()] = token
    localStorage.setItem(TOKEN_STORE_KEY, JSON.stringify(map))
  } catch {
    // Ignore storage failures
  }
}

export function getSavedRoomToken(code) {
  if (!code) return null
  const map = loadTokens()
  return map[code.toUpperCase()] || null
}

/**
 * Determine room WebSocket endpoint:
 * 1. Explicit `VITE_ROOM_WS_URL` env var (for Cloudflare Durable Objects / production)
 * 2. Local dev or home Wi-Fi LAN (`localhost`, `127.0.0.1`, `192.168.*`, `10.*`, `172.16-31.*`, `*.local`):
 *    uses same-origin `/ws` proxied by Vite to `ws://127.0.0.1:8787` so phones at home connect seamlessly.
 * 3. `null` if running on a deployed static host without a backend URL configured.
 */
function isLocalOrLanHost(host) {
  if (!host) return false
  if (host === 'localhost' || host === '127.0.0.1' || host === '::1') return true
  if (host.endsWith('.local')) return true
  if (/^192\.168\.\d{1,3}\.\d{1,3}$/.test(host)) return true
  if (/^10\.\d{1,3}\.\d{1,3}\.\d{1,3}$/.test(host)) return true
  if (/^172\.(1[6-9]|2\d|3[01])\.\d{1,3}\.\d{1,3}$/.test(host)) return true
  return false
}

export function resolveRoomWsUrl() {
  const configured = import.meta.env.VITE_ROOM_WS_URL
  if (configured && typeof configured === 'string') {
    return configured.replace(/\/$/, '')
  }
  if (typeof window !== 'undefined' && (import.meta.env.DEV || isLocalOrLanHost(window.location.hostname))) {
    const proto = window.location.protocol === 'https:' ? 'wss:' : 'ws:'
    return `${proto}//${window.location.host}/ws`
  }
  return null
}

export function useRoomClient() {
  const status = ref('idle') // 'idle' | 'connecting' | 'connected' | 'error' | 'unavailable'
  const errorCode = ref('') // 'ROOM_FULL' | 'ROOM_NOT_FOUND' | 'ROOM_STARTED' | ''
  const errorMessage = ref('')
  const submitError = ref('')
  const roomState = ref(null)
  const roomCode = ref('')
  const seat = ref(-1)
  const fullInfo = ref(null) // { maxHumans, occupiedHumans }

  /** @type {WebSocket | null} */
  let ws = null

  const closeSocket = () => {
    if (ws) {
      try {
        ws.close()
      } catch {
        // Ignore
      }
      ws = null
    }
  }

  const sendPayload = (payload) => {
    if (ws && ws.readyState === WebSocket.OPEN) {
      ws.send(JSON.stringify(payload))
    }
  }

  const connectAndSend = (codeForRouting, initialPayload) => {
    const baseUrl = resolveRoomWsUrl()
    if (!baseUrl) {
      status.value = 'unavailable'
      errorMessage.value =
        'Live room server is not configured on this deployment yet. Play Solo vs 3 Bots anytime, or deploy the included Cloudflare Worker.'
      return
    }

    closeSocket()
    status.value = 'connecting'
    errorCode.value = ''
    errorMessage.value = ''
    submitError.value = ''
    fullInfo.value = null

    const targetUrl =
      baseUrl.includes('/ws')
        ? `${baseUrl}${baseUrl.includes('?') ? '&' : '?'}code=${encodeURIComponent(codeForRouting)}`
        : `${baseUrl}/ws?code=${encodeURIComponent(codeForRouting)}`

    try {
      ws = new WebSocket(targetUrl)
    } catch {
      status.value = 'error'
      errorMessage.value = 'Could not connect to the room server.'
      return
    }

    ws.addEventListener('open', () => {
      status.value = 'connected'
      sendPayload(initialPayload)
    })

    ws.addEventListener('message', (event) => {
      let msg
      try {
        msg = JSON.parse(String(event.data))
      } catch {
        return
      }

      if (msg.type === 'JOINED') {
        roomCode.value = msg.code
        seat.value = msg.seat
        if (msg.token) saveToken(msg.code, msg.token)
        return
      }

      if (msg.type === 'ROOM_STATE') {
        roomState.value = msg
        roomCode.value = msg.code
        seat.value = msg.viewerSeat
        submitError.value = ''
        return
      }

      if (msg.type === 'ROOM_FULL') {
        errorCode.value = 'ROOM_FULL'
        errorMessage.value = msg.message || 'This room is full.'
        fullInfo.value = {
          maxHumans: msg.maxHumans,
          occupiedHumans: msg.occupiedHumans,
        }
        status.value = 'error'
        closeSocket()
        return
      }

      if (msg.type === 'ROOM_NOT_FOUND' || msg.type === 'ROOM_STARTED') {
        errorCode.value = msg.type
        errorMessage.value = msg.message || 'Unable to join room.'
        status.value = 'error'
        closeSocket()
        return
      }

      if (msg.type === 'SUBMIT_ERROR') {
        submitError.value = msg.errors?.[0] || 'Invalid hand arrangement.'
        return
      }

      if (msg.type === 'ERROR') {
        errorMessage.value = msg.message || 'Something went wrong.'
      }
    })

    ws.addEventListener('error', () => {
      if (status.value === 'connecting') {
        status.value = 'error'
        errorMessage.value =
          'Could not reach the room server. Make sure `npm run room-server` is running locally or configure `VITE_ROOM_WS_URL`.'
      }
    })

    ws.addEventListener('close', () => {
      if (status.value === 'connected') {
        status.value = 'error'
        errorMessage.value = 'Disconnected from room. Refresh or rejoin to reclaim your seat.'
      }
    })
  }

  const createRoom = ({ name, maxHumans, targetScore }) => {
    const code = generateRoomCode(6)
    connectAndSend(code, {
      type: 'CREATE_ROOM',
      name,
      maxHumans,
      targetScore,
    })
  }

  const joinRoom = ({ code, name }) => {
    const cleanCode = String(code || '').trim().toUpperCase()
    const token = getSavedRoomToken(cleanCode)
    connectAndSend(cleanCode, {
      type: 'JOIN_ROOM',
      code: cleanCode,
      name,
      token,
    })
  }

  const setMaxHumans = (maxHumans) => sendPayload({ type: 'SET_MAX_HUMANS', maxHumans })
  const startGame = () => sendPayload({ type: 'START_GAME' })
  const submitHand = (groups) => sendPayload({ type: 'SUBMIT_HAND', groups })
  const autoPlaySeat = (targetSeat) => sendPayload({ type: 'AUTO_PLAY_SEAT', targetSeat })
  const nextDeal = () => sendPayload({ type: 'NEXT_DEAL' })
  const rematch = () => sendPayload({ type: 'REMATCH' })
  const sendChat = (text) => sendPayload({ type: 'CHAT_MESSAGE', text })

  const leaveRoom = () => {
    closeSocket()
    roomState.value = null
    roomCode.value = ''
    seat.value = -1
    status.value = 'idle'
    errorCode.value = ''
    errorMessage.value = ''
    submitError.value = ''
    fullInfo.value = null
  }

  onBeforeUnmount(() => {
    closeSocket()
  })

  return {
    status,
    errorCode,
    errorMessage,
    submitError,
    roomState,
    roomCode,
    seat,
    fullInfo,
    createRoom,
    joinRoom,
    setMaxHumans,
    startGame,
    submitHand,
    autoPlaySeat,
    nextDeal,
    rematch,
    sendChat,
    leaveRoom,
  }
}
