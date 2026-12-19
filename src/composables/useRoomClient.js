import { ref, onBeforeUnmount } from 'vue'
import { generateRoomCode } from '../game/deck.js'

const TOKEN_STORE_KEY = 'hazari_room_tokens_v1'
const DEFAULT_PROD_ROOM_WS_URL = 'wss://hazari-rooms.moznony.workers.dev/ws'
const PING_INTERVAL_MS = 25000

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
  return DEFAULT_PROD_ROOM_WS_URL
}

export function useRoomClient() {
  const status = ref('idle') // 'idle' | 'connecting' | 'connected' | 'reconnecting' | 'error' | 'unavailable'
  const errorCode = ref('') // 'ROOM_FULL' | 'ROOM_NOT_FOUND' | 'ROOM_STARTED' | ''
  const errorMessage = ref('')
  const submitError = ref('')
  const roomState = ref(null)
  const roomCode = ref('')
  const seat = ref(-1)
  const fullInfo = ref(null)

  /** @type {WebSocket | null} */
  let ws = null
  let intentionalClose = false
  let reconnectTimer = null
  let reconnectAttempt = 0
  let pingTimer = null
  let lastPlayerName = ''

  const clearTimers = () => {
    if (reconnectTimer) {
      clearTimeout(reconnectTimer)
      reconnectTimer = null
    }
    if (pingTimer) {
      clearInterval(pingTimer)
      pingTimer = null
    }
  }

  const startHeartbeat = () => {
    if (pingTimer) clearInterval(pingTimer)
    pingTimer = setInterval(() => {
      if (ws && ws.readyState === WebSocket.OPEN) {
        ws.send(JSON.stringify({ type: 'PING' }))
      }
    }, PING_INTERVAL_MS)
  }

  const closeSocket = (manual = false) => {
    intentionalClose = manual
    clearTimers()
    if (ws) {
      const socket = ws
      ws = null
      try {
        socket.close()
      } catch {
        // Ignore
      }
    }
  }

  const sendPayload = (payload) => {
    if (ws && ws.readyState === WebSocket.OPEN) {
      ws.send(JSON.stringify(payload))
    }
  }

  const scheduleReconnect = () => {
    if (intentionalClose || !roomCode.value) return
    const savedToken = getSavedRoomToken(roomCode.value)
    if (!savedToken) return

    if (reconnectTimer) clearTimeout(reconnectTimer)
    status.value = 'reconnecting'
    const delay = Math.min(4000, 400 * Math.pow(1.6, reconnectAttempt))
    reconnectAttempt += 1

    reconnectTimer = setTimeout(() => {
      if (intentionalClose || !roomCode.value) return
      const token = getSavedRoomToken(roomCode.value)
      if (!token) return
      connectAndSend(
        roomCode.value,
        {
          type: 'JOIN_ROOM',
          code: roomCode.value,
          name: lastPlayerName,
          token,
        },
        true
      )
    }, delay)
  }

  const connectAndSend = (codeForRouting, initialPayload, isReconnect = false) => {
    const baseUrl = resolveRoomWsUrl()
    if (!baseUrl) {
      status.value = 'unavailable'
      errorMessage.value =
        'Live room server is not configured on this deployment yet. Play Solo vs 3 Bots anytime.'
      return
    }

    closeSocket(false)
    intentionalClose = false
    if (!isReconnect) {
      status.value = 'connecting'
      errorCode.value = ''
      errorMessage.value = ''
      submitError.value = ''
      fullInfo.value = null
      reconnectAttempt = 0
    } else {
      status.value = 'reconnecting'
    }

    const targetUrl = baseUrl.includes('/ws')
      ? `${baseUrl}${baseUrl.includes('?') ? '&' : '?'}code=${encodeURIComponent(codeForRouting)}`
      : `${baseUrl}/ws?code=${encodeURIComponent(codeForRouting)}`

    let socket
    try {
      socket = new WebSocket(targetUrl)
    } catch {
      if (isReconnect) {
        scheduleReconnect()
      } else {
        status.value = 'error'
        errorMessage.value = 'Could not connect to the room server.'
      }
      return
    }

    ws = socket

    socket.addEventListener('open', () => {
      if (ws !== socket) return
      status.value = 'connected'
      errorMessage.value = ''
      reconnectAttempt = 0
      startHeartbeat()
      sendPayload(initialPayload)
    })

    socket.addEventListener('message', (event) => {
      if (ws !== socket) return
      let msg
      try {
        msg = JSON.parse(String(event.data))
      } catch {
        return
      }

      if (msg.type === 'PONG') return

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
        status.value = 'connected'
        errorMessage.value = ''
        submitError.value = ''
        return
      }

      if (msg.type === 'ROOM_FULL') {
        intentionalClose = true
        errorCode.value = 'ROOM_FULL'
        errorMessage.value = msg.message || 'This room is full.'
        fullInfo.value = {
          maxHumans: msg.maxHumans,
          occupiedHumans: msg.occupiedHumans,
        }
        status.value = 'error'
        closeSocket(true)
        return
      }

      if (msg.type === 'ROOM_NOT_FOUND' || msg.type === 'ROOM_STARTED') {
        intentionalClose = true
        errorCode.value = msg.type
        errorMessage.value = msg.message || 'Unable to join room.'
        status.value = 'error'
        closeSocket(true)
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

    socket.addEventListener('error', () => {
      if (ws !== socket) return
      // Let close handler drive silent reconnect when returning from background apps
      if (!isReconnect && !roomState.value) {
        status.value = 'error'
        errorMessage.value = 'Could not reach the room server. Please try again.'
      }
    })

    socket.addEventListener('close', () => {
      if (ws !== socket) return
      ws = null
      if (pingTimer) {
        clearInterval(pingTimer)
        pingTimer = null
      }
      if (intentionalClose) return

      if (roomState.value && getSavedRoomToken(roomCode.value)) {
        // Silently reclaim the player's seat (ideal when minimizing to share on WhatsApp)
        scheduleReconnect()
      } else {
        status.value = 'error'
        errorMessage.value = 'Connection lost. Please rejoin the room.'
      }
    })
  }

  // Reconnect immediately whenever user switches back from WhatsApp / unlocks phone / regains signal
  const handleWake = () => {
    if (intentionalClose || !roomCode.value) return
    if (typeof document !== 'undefined' && document.visibilityState === 'hidden') return
    if (ws && (ws.readyState === WebSocket.OPEN || ws.readyState === WebSocket.CONNECTING)) return
    const savedToken = getSavedRoomToken(roomCode.value)
    if (!savedToken) return
    reconnectAttempt = 0
    connectAndSend(
      roomCode.value,
      {
        type: 'JOIN_ROOM',
        code: roomCode.value,
        name: lastPlayerName,
        token: savedToken,
      },
      true
    )
  }

  if (typeof window !== 'undefined') {
    document.addEventListener('visibilitychange', handleWake)
    window.addEventListener('online', handleWake)
    window.addEventListener('pageshow', handleWake)
  }

  const createRoom = ({ name, maxHumans, targetScore }) => {
    lastPlayerName = String(name || '').trim()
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
    lastPlayerName = String(name || '').trim()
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
  const nextDeal = () => sendPayload({ type: 'NEXT_DEAL' })
  const rematch = () => sendPayload({ type: 'REMATCH' })
  const sendChat = (text) => sendPayload({ type: 'CHAT_MESSAGE', text })

  const leaveRoom = () => {
    closeSocket(true)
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
    if (typeof window !== 'undefined') {
      document.removeEventListener('visibilitychange', handleWake)
      window.removeEventListener('online', handleWake)
      window.removeEventListener('pageshow', handleWake)
    }
    closeSocket(true)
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
    nextDeal,
    rematch,
    sendChat,
    leaveRoom,
  }
}
