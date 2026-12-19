<template>
  <div class="container room-container">
    <div class="view-header" :class="{ compact: Boolean(roomState?.match) }">
      <div>
        <h1>{{ roomState ? `Room ${roomState.code}` : routeCode ? `Join Room ${routeCode}` : 'Friend Rooms' }}</h1>
        <p v-if="roomState && !roomState.match">
          Private group chat &amp; real-player Hazari table — no bots ({{ roomState.occupiedHumans }}/{{ roomState.maxHumans }} friends).
        </p>
        <p v-else-if="routeCode && !roomState">
          Enter your name to join this private group and receive your own 13 cards.
        </p>
        <p v-else-if="!roomState">
          Create a private group room with a unique invite link, group chat, and real friends only (no bots).
        </p>
      </div>
      <button
        v-if="roomState"
        type="button"
        class="btn-danger-ghost compact"
        @click="handleLeave"
      >
        Leave Room
      </button>
    </div>

    <DisclaimerBanner v-if="!roomState?.match" compact class="mb-16" />

    <!-- Server Not Configured State -->
    <div v-if="status === 'unavailable'" class="glass notice-card">
      <h2>Live Room Server Setup Needed</h2>
      <p>{{ errorMessage }}</p>
      <pre class="deploy-cmd">npx wrangler login &amp;&amp; npx wrangler deploy</pre>
      <p class="small-note">
        Then set <code>VITE_ROOM_WS_URL</code> to your Worker's <code>wss://</code> URL and rebuild.
      </p>
      <div class="notice-actions">
        <router-link to="/play" class="cta-btn">Play Solo vs 3 Bots</router-link>
        <router-link to="/" class="cta-secondary">Open Score Tracker</router-link>
      </div>
    </div>

    <!-- Room Full State (Never a dead end!) -->
    <div v-else-if="errorCode === 'ROOM_FULL'" class="glass notice-card">
      <h2>This Room Is Full ({{ fullInfo?.occupiedHumans }}/{{ fullInfo?.maxHumans }})</h2>
      <p>All seats for room <strong>{{ routeCode }}</strong> are already taken.</p>
      <div class="notice-actions">
        <button type="button" @click="resetToLobbyForms">Create Your Own Room</button>
        <router-link to="/play" class="cta-secondary">Play Solo vs 3 Bots</router-link>
      </div>
    </div>

    <!-- Active Group Lobby + Chat -->
    <div v-else-if="roomState && roomState.status === 'lobby'" class="room-split">
      <section class="glass lobby-card">
        <div class="lobby-top">
          <div>
            <span class="room-code-label">Unique Room Token</span>
            <div class="room-code-row">
              <strong class="room-code">{{ roomState.code }}</strong>
              <button type="button" class="btn-secondary compact" @click="copyInvite">
                {{ copied ? 'Copied Link!' : 'Copy Invite' }}
              </button>
              <button v-if="canNativeShare" type="button" class="btn-secondary compact" @click="nativeShare">
                Share
              </button>
              <a :href="whatsappShareUrl" target="_blank" rel="noopener noreferrer" class="wa-btn">
                WhatsApp
              </a>
            </div>
          </div>

          <span class="cap-badge">
            {{ roomState.occupiedHumans }} / {{ roomState.maxHumans }} friends
          </span>
        </div>

        <p class="share-hint">
          Invite link: <code>{{ inviteUrl }}</code>
        </p>

        <p v-if="isLocalhostUrl" class="lan-note">
          <strong>Playing at home on Wi-Fi?</strong> Open this site using your computer's
          <code>Network</code> URL (e.g. <code>http://192.168.x.x:5173/room/{{ roomState.code }}</code>)
          so friends' phones on the same Wi-Fi can join.
        </p>

        <!-- Host Room Size Selector -->
        <div v-if="isHost" class="host-controls">
          <span class="control-label">Room size (real friends only — no bots):</span>
          <div class="pill-group" role="radiogroup" aria-label="Room size">
            <button
              v-for="n in [2, 3, 4]"
              :key="n"
              type="button"
              role="radio"
              :aria-checked="roomState.maxHumans === n"
              class="pill-option"
              :class="{ active: roomState.maxHumans === n }"
              :disabled="n < roomState.occupiedHumans"
              @click="setMaxHumans(n)"
            >
              {{ n }} Friends
            </button>
          </div>
          <span class="control-note">
            Each friend gets 13 random cards ({{ roomState.maxHumans === 4 ? 'all 52 dealt' : `${roomState.maxHumans * 13} dealt, ${52 - roomState.maxHumans * 13} undealt` }}).
          </span>
        </div>

        <!-- Real Player Seat Cards (No Bots!) -->
        <div class="lobby-seats">
          <div
            v-for="s in roomState.lobbySeats"
            :key="s.seat"
            class="lobby-seat"
            :class="s.type"
          >
            <div class="seat-label">Seat {{ s.seat + 1 }}</div>
            <strong>{{ s.name }}</strong>
            <div class="seat-badges">
              <span v-if="s.isHost" class="mini-badge host">Host</span>
              <span v-if="s.seat === roomState.viewerSeat" class="mini-badge you">You</span>
              <span v-if="s.type === 'open'" class="mini-badge open">Open</span>
              <span v-else-if="!s.connected" class="mini-badge off">Reconnecting</span>
            </div>
          </div>
        </div>

        <p v-if="status === 'reconnecting'" class="reconnecting-note" role="status">
          Reconnecting to room...
        </p>
        <p v-else-if="errorMessage" class="form-error" role="alert">{{ errorMessage }}</p>

        <button
          v-if="isHost"
          type="button"
          class="btn-block start-btn"
          :disabled="roomState.occupiedHumans < 2"
          @click="startGame"
        >
          {{
            roomState.occupiedHumans < 2
              ? 'Waiting for at least 1 more friend to join...'
              : `Deal Random Cards (${roomState.occupiedHumans} Friends)`
          }}
        </button>
        <p v-else class="guest-wait">
          Waiting for the host to deal the cards...
        </p>
      </section>

      <RoomChat
        :messages="roomState.messages || []"
        :viewer-seat="roomState.viewerSeat"
        :default-open="true"
        @send="sendChat"
      />
    </div>

    <!-- Active Multiplayer Game + Group Chat -->
    <section v-else-if="roomState && roomState.match" class="room-game">
      <div class="room-bar">
        <span class="room-bar-code">Invite code: <strong>{{ roomState.code }}</strong></span>
        <button type="button" class="btn-secondary compact" @click="copyInvite">
          {{ copied ? 'Copied!' : 'Copy Invite Link' }}
        </button>
      </div>

      <!-- Disconnected Player Status (No bot takeover!) -->
      <div v-if="status === 'reconnecting'" class="reconnecting-note mb-16" role="status">
        Reconnecting to room...
      </div>
      <div
        v-else-if="disconnectedPlayers.length"
        class="disconnect-banner"
        role="status"
      >
        <span>
          Waiting for <strong>{{ disconnectedPlayers.map((p) => p.name).join(', ') }}</strong> to reconnect...
        </span>
      </div>

      <HazariTable
        :view="roomState.match"
        :is-solo="false"
        :can-advance-deal="isHost"
        :submit-error="submitError"
        @submit-hand="submitHand"
        @next-deal="nextDeal"
        @rematch="rematch"
        @leave="handleLeave"
      />

      <RoomChat
        mode="drawer"
        :messages="roomState.messages || []"
        :viewer-seat="roomState.viewerSeat"
        @send="sendChat"
      />
    </section>

    <!-- Focused Invite-Link Join Card (when opening /room/CODE) -->
    <div v-else-if="routeCode && !showBothForms" class="invite-join-wrap">
      <form class="glass invite-join-card" @submit.prevent="onJoin">
        <span class="invite-pill">Private Group Invite</span>
        <h2>Join Room <code>{{ routeCode }}</code></h2>
        <p class="form-sub">
          You'll join the group chat and get your own private 13-card hand when the host deals.
        </p>

        <div class="field">
          <label for="invite-join-name">Your Name</label>
          <input
            id="invite-join-name"
            v-model="joinName"
            name="invite_join_name"
            type="text"
            maxlength="24"
            placeholder="Enter your name"
            autofocus
          />
        </div>

        <p v-if="localError || errorMessage" class="form-error" role="alert">
          {{ localError || errorMessage }}
        </p>

        <button type="submit" class="btn-block" :disabled="status === 'connecting'">
          {{ status === 'connecting' ? 'Joining...' : 'Join Room & Chat' }}
        </button>

        <button
          type="button"
          class="link-btn"
          @click="showBothForms = true"
        >
          Or create your own room instead
        </button>
      </form>
    </div>

    <!-- Create / Join Forms (Sleek Pill Pickers — Zero Ugly OS Dropdowns!) -->
    <div v-else class="forms-grid">
      <form class="glass room-form" @submit.prevent="onCreate">
        <h2>Create a Group Room</h2>
        <p class="form-sub">Real friends only — no bots. Pick room size and share the invite link.</p>

        <div class="field">
          <label for="create-name">Your Name</label>
          <input
            id="create-name"
            v-model="createName"
            name="create_name"
            type="text"
            maxlength="24"
            placeholder="Host name"
          />
        </div>

        <div class="field">
          <span class="field-label" id="room-size-label">Number of Friends</span>
          <div class="pill-group" role="radiogroup" aria-labelledby="room-size-label">
            <button
              v-for="n in [2, 3, 4]"
              :key="'size-' + n"
              type="button"
              role="radio"
              :aria-checked="createMaxHumans === n"
              class="pill-option"
              :class="{ active: createMaxHumans === n }"
              @click="createMaxHumans = n"
            >
              {{ n }} Friends
            </button>
          </div>
          <span class="field-hint">
            {{
              createMaxHumans === 4
                ? 'Full 52-card deal (13 cards each).'
                : `${createMaxHumans * 13} cards dealt (13 each), ${52 - createMaxHumans * 13} left undealt.`
            }}
          </span>
        </div>

        <div class="field">
          <span class="field-label" id="target-score-label">Winning Score</span>
          <div class="pill-group" role="radiogroup" aria-labelledby="target-score-label">
            <button
              v-for="opt in targetOptions"
              :key="opt.value"
              type="button"
              role="radio"
              :aria-checked="createTarget === opt.value"
              class="pill-option"
              :class="{ active: createTarget === opt.value }"
              @click="createTarget = opt.value"
            >
              {{ opt.label }}
            </button>
          </div>
        </div>

        <button type="submit" class="btn-block create-btn" :disabled="status === 'connecting'">
          {{ status === 'connecting' ? 'Creating...' : 'Create Room & Get Link' }}
        </button>
      </form>

      <form class="glass room-form" @submit.prevent="onJoin">
        <h2>Join With Token</h2>
        <p class="form-sub">Got a 6-character code or link from a friend? Jump right in.</p>

        <div class="field">
          <label for="join-code">Room Token</label>
          <input
            id="join-code"
            v-model="joinCodeInput"
            name="room_code"
            type="text"
            autocomplete="off"
            maxlength="8"
            placeholder="e.g. K7P4MX"
            class="code-input"
          />
        </div>

        <div class="field">
          <label for="join-name">Your Name</label>
          <input
            id="join-name"
            v-model="joinName"
            name="join_name"
            type="text"
            maxlength="24"
            placeholder="Your name"
          />
        </div>

        <p v-if="localError || errorMessage" class="form-error" role="alert">
          {{ localError || errorMessage }}
        </p>

        <button type="submit" class="btn-secondary btn-block" :disabled="status === 'connecting'">
          {{ status === 'connecting' ? 'Joining...' : 'Join Room' }}
        </button>
      </form>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, watch, onMounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import DisclaimerBanner from '../components/DisclaimerBanner.vue'
import HazariTable from '../components/HazariTable.vue'
import RoomChat from '../components/RoomChat.vue'
import { getSavedRoomToken, useRoomClient } from '../composables/useRoomClient.js'

const route = useRoute()
const router = useRouter()

const targetOptions = [
  { value: 500, label: '500 pts' },
  { value: 1000, label: '1,000 pts' },
  { value: 1500, label: '1,500 pts' },
]

const {
  status,
  errorCode,
  errorMessage,
  submitError,
  roomState,
  roomCode,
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
} = useRoomClient()

const createName = ref('')
const createMaxHumans = ref(4)
const createTarget = ref(1000)

const joinCodeInput = ref('')
const joinName = ref('')
const localError = ref('')
const copied = ref(false)
const showBothForms = ref(false)

const routeCode = computed(() =>
  typeof route.params.code === 'string' ? route.params.code.toUpperCase() : ''
)

const isHost = computed(
  () => roomState.value && roomState.value.viewerSeat === roomState.value.hostSeat
)

const inviteUrl = computed(() => {
  if (!roomState.value || typeof window === 'undefined') return ''
  return `${window.location.origin}/room/${roomState.value.code}`
})

const isLocalhostUrl = computed(() => {
  if (typeof window === 'undefined') return false
  return window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1'
})

const canNativeShare = computed(
  () => typeof navigator !== 'undefined' && typeof navigator.share === 'function'
)

const whatsappShareUrl = computed(() => {
  const text = encodeURIComponent(
    `Join my Hazari group room! Token: ${roomState.value?.code}\n${inviteUrl.value}`
  )
  return `https://wa.me/?text=${text}`
})

const disconnectedPlayers = computed(() => {
  const match = roomState.value?.match
  if (!match) return []
  return match.players.filter((p) => !p.connected)
})

watch(roomCode, (code) => {
  if (code && route.params.code !== code) {
    router.replace(`/room/${code}`)
  }
})

watch(
  [() => roomState.value?.code, routeCode],
  ([activeCode, urlCode]) => {
    if (activeCode) {
      document.title = `Room ${activeCode} — Hazari`
    } else if (urlCode) {
      document.title = `Join Room ${urlCode} — Hazari`
    } else {
      document.title = 'Friend Rooms — Hazari'
    }
  },
  { immediate: true }
)

onMounted(() => {
  if (routeCode.value) {
    joinCodeInput.value = routeCode.value
    const savedToken = getSavedRoomToken(routeCode.value)
    if (savedToken) {
      joinRoom({ code: routeCode.value, name: '' })
    }
  }
})

const onCreate = () => {
  localError.value = ''
  createRoom({
    name: createName.value.trim() || 'Host',
    maxHumans: createMaxHumans.value,
    targetScore: createTarget.value,
  })
}

const onJoin = () => {
  localError.value = ''
  const code = (joinCodeInput.value || routeCode.value).trim().toUpperCase()
  if (code.length < 4) {
    localError.value = 'Enter the room token from your friend.'
    return
  }
  joinRoom({ code, name: joinName.value.trim() || 'Player' })
}

const copyInvite = async () => {
  const text = inviteUrl.value
  if (!text) return
  try {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(text)
    } else {
      const ta = document.createElement('textarea')
      ta.value = text
      ta.style.position = 'fixed'
      ta.style.opacity = '0'
      document.body.appendChild(ta)
      ta.focus()
      ta.select()
      document.execCommand('copy')
      document.body.removeChild(ta)
    }
    copied.value = true
    setTimeout(() => {
      copied.value = false
    }, 2000)
  } catch {
    copied.value = false
  }
}

const nativeShare = async () => {
  if (!canNativeShare.value || !roomState.value) return
  try {
    await navigator.share({
      title: `Hazari Room ${roomState.value.code}`,
      text: `Join my Hazari group room (token: ${roomState.value.code})!`,
      url: inviteUrl.value,
    })
  } catch {
    // Cancelled
  }
}

const resetToLobbyForms = () => {
  showBothForms.value = true
  leaveRoom()
  router.replace('/room')
}

const handleLeave = () => {
  showBothForms.value = false
  leaveRoom()
  router.replace('/room')
}
</script>

<style scoped>
.room-container {
  max-width: 960px;
}

.view-header {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  margin-bottom: 14px;
}

.view-header.compact {
  margin-bottom: 8px;
}

.view-header.compact h1 {
  font-size: 19px;
}

.view-header h1 {
  font-size: 24px;
}

.view-header p {
  font-size: 13.5px;
  color: var(--text-muted);
}

.compact {
  padding: 7px 12px;
  font-size: 12px;
}

.mb-16 {
  margin-bottom: 16px;
}

.mt-16 {
  margin-top: 16px;
}

.room-split {
  display: grid;
  grid-template-columns: minmax(0, 1.45fr) minmax(260px, 1fr);
  gap: 16px;
  align-items: start;
}

.invite-join-wrap {
  max-width: 460px;
  margin: 12px auto 0;
}

.invite-join-card {
  text-align: center;
}

.invite-pill {
  display: inline-block;
  padding: 4px 10px;
  border-radius: 999px;
  background: var(--accent-soft);
  border: 1px solid rgba(34, 197, 94, 0.3);
  color: #4ade80;
  font-size: 11px;
  font-weight: 700;
  margin-bottom: 10px;
}

.invite-join-card h2 {
  font-size: 22px;
  margin-bottom: 6px;
}

.invite-join-card h2 code {
  color: #4ade80;
  letter-spacing: 0.1em;
}

.invite-join-card .field {
  text-align: left;
}

.link-btn {
  margin-top: 12px;
  background: transparent;
  color: var(--text-muted);
  border: none;
  font-size: 12.5px;
  padding: 4px 8px;
  text-decoration: underline;
}

.link-btn:hover:not(:disabled) {
  color: var(--text);
  box-shadow: none;
  transform: none;
}

.forms-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 16px;
}

.room-form h2 {
  font-size: 18px;
  margin-bottom: 4px;
}

.form-sub {
  font-size: 13px;
  color: var(--text-muted);
  margin-bottom: 16px;
}

.field {
  display: flex;
  flex-direction: column;
  gap: 7px;
  margin-bottom: 14px;
}

.field label,
.field-label {
  font-size: 13px;
  font-weight: 500;
  color: #cbd5e1;
}

.field-hint {
  font-size: 11.5px;
  color: var(--text-subtle);
}

/* Sleek segmented pill pickers (replaces native OS dropdowns) */
.pill-group {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 4px;
  padding: 4px;
  border-radius: var(--radius-md);
  background: rgba(2, 6, 23, 0.55);
  border: 1px solid var(--border);
}

.pill-option {
  padding: 9px 8px;
  border-radius: 9px;
  font-size: 12.5px;
  font-weight: 600;
  color: var(--text-muted);
  background: transparent;
  border: 1px solid transparent;
  white-space: nowrap;
  transition: background-color 0.15s ease, color 0.15s ease, border-color 0.15s ease;
}

.pill-option:hover:not(:disabled) {
  color: var(--text);
  background: rgba(255, 255, 255, 0.06);
  box-shadow: none;
  transform: none;
}

.pill-option.active {
  color: #032116;
  background: linear-gradient(135deg, #22c55e, #10b981);
  border-color: rgba(74, 222, 128, 0.45);
}

.pill-option.active:hover:not(:disabled) {
  color: #032116;
  background: linear-gradient(135deg, #22c55e, #10b981);
}

.create-btn {
  margin-top: 4px;
}

.code-input {
  text-transform: uppercase;
  letter-spacing: 0.16em;
  font-weight: 700;
}

.notice-card {
  max-width: 560px;
  margin: 12px auto 0;
  text-align: center;
}

.notice-card h2 {
  font-size: 20px;
  margin-bottom: 8px;
}

.notice-card p {
  font-size: 14px;
  color: var(--text-muted);
  margin-bottom: 14px;
}

.deploy-cmd {
  padding: 10px 14px;
  border-radius: var(--radius-sm);
  background: rgba(2, 6, 23, 0.75);
  border: 1px solid var(--border);
  color: #86efac;
  font-size: 13px;
  margin-bottom: 10px;
  overflow-x: auto;
}

.small-note {
  font-size: 12px !important;
}

.notice-actions {
  display: flex;
  justify-content: center;
  flex-wrap: wrap;
  gap: 10px;
  margin-top: 8px;
}

.cta-btn,
.cta-secondary {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  padding: 10px 16px;
  border-radius: var(--radius-md);
  font-size: 14px;
  font-weight: 600;
  text-decoration: none;
}

.cta-btn {
  background: linear-gradient(135deg, #22c55e, #10b981);
  color: #032116;
}

.cta-secondary {
  background: rgba(255, 255, 255, 0.06);
  border: 1px solid var(--border);
  color: var(--text);
}

.lobby-top {
  display: flex;
  flex-wrap: wrap;
  justify-content: space-between;
  align-items: flex-start;
  gap: 12px;
  margin-bottom: 10px;
}

.room-code-label {
  display: block;
  font-size: 11px;
  font-weight: 600;
  text-transform: uppercase;
  letter-spacing: 0.06em;
  color: var(--text-muted);
  margin-bottom: 4px;
}

.room-code-row {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px;
}

.room-code {
  font-size: 26px;
  letter-spacing: 0.14em;
  color: #4ade80;
}

.wa-btn {
  display: inline-flex;
  align-items: center;
  padding: 7px 12px;
  border-radius: var(--radius-md);
  background: rgba(34, 197, 94, 0.16);
  border: 1px solid rgba(34, 197, 94, 0.3);
  color: #86efac;
  font-size: 12px;
  font-weight: 600;
  text-decoration: none;
}

.cap-badge {
  font-size: 12px;
  font-weight: 600;
  color: var(--text);
  background: rgba(255, 255, 255, 0.08);
  padding: 6px 12px;
  border-radius: 999px;
}

.share-hint {
  font-size: 12px;
  color: var(--text-subtle);
  margin-bottom: 10px;
  word-break: break-all;
}

.share-hint code {
  color: #cbd5e1;
}

.lan-note {
  padding: 9px 12px;
  border-radius: var(--radius-sm);
  background: rgba(59, 130, 246, 0.1);
  border: 1px solid rgba(59, 130, 246, 0.28);
  color: #bfdbfe;
  font-size: 12px;
  line-height: 1.45;
  margin-bottom: 14px;
}

.lan-note code {
  color: #e0f2fe;
}

.host-controls {
  padding: 12px 14px;
  border-radius: var(--radius-md);
  background: rgba(255, 255, 255, 0.03);
  border: 1px solid var(--border);
  margin-bottom: 14px;
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.control-label {
  font-size: 13px;
  font-weight: 600;
}

.control-note {
  font-size: 12px;
  color: var(--text-muted);
}

.lobby-seats {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 10px;
  margin-bottom: 16px;
}

.lobby-seat {
  padding: 12px 14px;
  border-radius: var(--radius-md);
  background: rgba(255, 255, 255, 0.04);
  border: 1px solid var(--border);
}

.lobby-seat.human {
  border-color: rgba(34, 197, 94, 0.35);
}

.lobby-seat.open {
  border-style: dashed;
  color: var(--text-muted);
}

.seat-label {
  font-size: 11px;
  color: var(--text-subtle);
  margin-bottom: 4px;
}

.seat-badges {
  display: flex;
  flex-wrap: wrap;
  gap: 5px;
  margin-top: 6px;
}

.mini-badge {
  font-size: 10px;
  font-weight: 600;
  padding: 2px 6px;
  border-radius: 999px;
}

.mini-badge.host {
  background: rgba(245, 158, 11, 0.2);
  color: #fcd34d;
}

.mini-badge.you {
  background: rgba(59, 130, 246, 0.22);
  color: #93c5fd;
}

.mini-badge.open {
  background: rgba(255, 255, 255, 0.08);
  color: var(--text-muted);
}

.mini-badge.off {
  background: rgba(239, 68, 68, 0.2);
  color: #fca5a5;
}

.guest-wait {
  text-align: center;
  font-size: 14px;
  color: var(--text-muted);
}

.room-bar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 12px;
  font-size: 13px;
  color: var(--text-muted);
}

.room-bar-code strong {
  color: #4ade80;
  letter-spacing: 0.08em;
}

.disconnect-banner {
  padding: 10px 14px;
  border-radius: var(--radius-md);
  background: rgba(245, 158, 11, 0.14);
  border: 1px solid rgba(245, 158, 11, 0.35);
  color: #fde68a;
  font-size: 13px;
  margin-bottom: 12px;
}

.reconnecting-note {
  padding: 9px 12px;
  border-radius: var(--radius-sm);
  background: rgba(59, 130, 246, 0.14);
  border: 1px solid rgba(59, 130, 246, 0.32);
  color: #bfdbfe;
  font-size: 12.5px;
  text-align: center;
  margin-bottom: 12px;
}

@media (max-width: 780px) {
  .room-split {
    grid-template-columns: 1fr;
  }
}

@media (max-width: 680px) {
  .room-container {
    padding-top: 12px;
    padding-bottom: 12px;
  }

  .forms-grid,
  .lobby-seats {
    grid-template-columns: 1fr;
  }
}
</style>
