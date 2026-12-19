<template>
  <!-- FLOATING DRAWER MODE (instant mobile chat during active gameplay) -->
  <div v-if="mode === 'drawer'" class="chat-drawer-root">
    <button
      type="button"
      class="chat-fab"
      :class="{ buzz: pulsing }"
      :aria-expanded="open"
      aria-label="Open group chat"
      @click="openDrawer"
    >
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
        <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
      </svg>
      <span>Chat</span>
      <span v-if="unread > 0" class="unread-dot fab-badge">{{ unread }}</span>
    </button>

    <transition name="drawer-fade">
      <div v-if="open" class="drawer-backdrop" @click="closeDrawer">
        <aside
          class="drawer-sheet"
          role="dialog"
          aria-modal="true"
          aria-label="Room group chat"
          @click.stop
        >
          <div class="chat-head">
            <div class="chat-title-wrap">
              <h3>Group Chat</h3>
              <span class="chat-count">{{ chatCount }} message{{ chatCount === 1 ? '' : 's' }}</span>
            </div>
            <button
              type="button"
              class="btn-secondary toggle-btn"
              aria-label="Close chat"
              @click="closeDrawer"
            >
              Close
            </button>
          </div>

          <div ref="listRef" class="chat-messages drawer-messages">
            <p v-if="!messages.length" class="chat-empty">
              Say hi to your friends while you play.
            </p>
            <div
              v-for="m in messages"
              :key="m.id"
              class="chat-item"
              :class="{
                system: m.kind === 'system',
                mine: m.kind === 'chat' && m.seat === viewerSeat,
              }"
            >
              <span v-if="m.kind === 'system'" class="system-text">{{ m.text }}</span>
              <template v-else>
                <div class="msg-meta">
                  <strong class="msg-sender">
                    {{ m.seat === viewerSeat ? 'You' : m.sender }}
                  </strong>
                  <span class="msg-time">{{ formatTime(m.time) }}</span>
                </div>
                <p class="msg-text">{{ m.text }}</p>
              </template>
            </div>
          </div>

          <form class="chat-form" @submit.prevent="handleSend">
            <label for="drawer-chat-input" class="sr-only">Send a message to the room</label>
            <input
              id="drawer-chat-input"
              v-model="draft"
              name="chat_message"
              type="text"
              autocomplete="off"
              maxlength="280"
              placeholder="Message the group..."
            />
            <button type="submit" class="send-btn" :disabled="!draft.trim()">Send</button>
          </form>
        </aside>
      </div>
    </transition>
  </div>

  <!-- INLINE MODE (used beside Lobby) -->
  <aside v-else class="glass chat-card" aria-label="Room group chat">
    <div class="chat-head">
      <div class="chat-title-wrap">
        <h3>Group Chat</h3>
        <span class="chat-count">{{ chatCount }} message{{ chatCount === 1 ? '' : 's' }}</span>
      </div>
      <button
        type="button"
        class="btn-secondary toggle-btn"
        :aria-expanded="open"
        @click="toggleOpen"
      >
        {{ open ? 'Hide' : 'Open' }}
        <span v-if="!open && unread > 0" class="unread-dot">{{ unread }}</span>
      </button>
    </div>

    <template v-if="open">
      <div ref="listRef" class="chat-messages">
        <p v-if="!messages.length" class="chat-empty">
          Say hi to your friends while you wait or play.
        </p>
        <div
          v-for="m in messages"
          :key="m.id"
          class="chat-item"
          :class="{
            system: m.kind === 'system',
            mine: m.kind === 'chat' && m.seat === viewerSeat,
          }"
        >
          <span v-if="m.kind === 'system'" class="system-text">{{ m.text }}</span>
          <template v-else>
            <div class="msg-meta">
              <strong class="msg-sender">
                {{ m.seat === viewerSeat ? 'You' : m.sender }}
              </strong>
              <span class="msg-time">{{ formatTime(m.time) }}</span>
            </div>
            <p class="msg-text">{{ m.text }}</p>
          </template>
        </div>
      </div>

      <form class="chat-form" @submit.prevent="handleSend">
        <label for="room-chat-input" class="sr-only">Send a message to the room</label>
        <input
          id="room-chat-input"
          v-model="draft"
          name="chat_message"
          type="text"
          autocomplete="off"
          maxlength="280"
          placeholder="Message the group..."
        />
        <button type="submit" class="send-btn" :disabled="!draft.trim()">Send</button>
      </form>
    </template>
  </aside>
</template>

<script setup>
import { ref, computed, watch, nextTick, onBeforeUnmount } from 'vue'

const props = defineProps({
  messages: { type: Array, default: () => [] },
  viewerSeat: { type: Number, default: -1 },
  defaultOpen: { type: Boolean, default: true },
  mode: { type: String, default: 'inline' }, // 'inline' | 'drawer'
})

const emit = defineEmits(['send'])

const open = ref(props.mode === 'drawer' ? false : props.defaultOpen)
const draft = ref('')
const unread = ref(0)
const pulsing = ref(false)
const listRef = ref(null)
let buzzTimer = null
let initialized = false
const seenIds = new Set()

const chatCount = computed(() =>
  props.messages.filter((m) => m.kind === 'chat').length
)

const triggerHapticBuzz = () => {
  try {
    if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
      navigator.vibrate(35)
    }
  } catch {
    // Ignore on browsers/devices without vibration support (e.g. iOS Safari)
  }
  pulsing.value = true
  if (buzzTimer) clearTimeout(buzzTimer)
  buzzTimer = setTimeout(() => {
    pulsing.value = false
  }, 500)
}

const formatTime = (ts) => {
  try {
    return new Date(ts).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
  } catch {
    return ''
  }
}

const scrollToBottom = async () => {
  await nextTick()
  if (listRef.value) {
    listRef.value.scrollTop = listRef.value.scrollHeight
  }
}

const openDrawer = () => {
  open.value = true
  unread.value = 0
  scrollToBottom()
}

const closeDrawer = () => {
  open.value = false
}

const toggleOpen = () => {
  open.value = !open.value
  if (open.value) {
    unread.value = 0
    scrollToBottom()
  }
}

// Seed seenIds on initial mount so existing history never vibrates or counts unread
watch(
  () => props.messages,
  (list) => {
    if (!Array.isArray(list)) return
    if (!initialized) {
      for (const m of list) seenIds.add(m.id)
      initialized = true
      return
    }

    let newFriendChat = false
    for (const m of list) {
      if (seenIds.has(m.id)) continue
      seenIds.add(m.id)
      if (m.kind === 'chat' && m.seat !== props.viewerSeat) {
        newFriendChat = true
        if (!open.value) {
          unread.value += 1
        }
      }
    }

    if (newFriendChat) {
      triggerHapticBuzz()
    }
    if (open.value) {
      scrollToBottom()
    }
  },
  { immediate: true, deep: true }
)

onBeforeUnmount(() => {
  if (buzzTimer) clearTimeout(buzzTimer)
})

const handleSend = () => {
  const clean = draft.value.trim()
  if (!clean) return
  emit('send', clean)
  draft.value = ''
}
</script>

<style scoped>
/* Floating Action Button (drawer mode) */
.chat-fab {
  position: fixed;
  right: 16px;
  top: 70px;
  z-index: 28;
  display: inline-flex;
  align-items: center;
  gap: 7px;
  padding: 9px 14px;
  border-radius: 999px;
  background: rgba(15, 23, 42, 0.96);
  color: var(--text);
  border: 1.5px solid rgba(34, 197, 94, 0.45);
  box-shadow: 0 8px 24px rgba(0, 0, 0, 0.45);
  font-size: 13px;
  font-weight: 700;
}

.chat-fab:hover:not(:disabled) {
  background: rgba(22, 34, 58, 0.98);
  border-color: #22c55e;
  box-shadow: 0 10px 26px rgba(16, 185, 129, 0.28);
}

.chat-fab.buzz {
  animation: chatPulse 0.45s ease;
}

@keyframes chatPulse {
  0%, 100% { transform: scale(1); }
  25% { transform: scale(1.09) rotate(-3deg); }
  60% { transform: scale(1.07) rotate(3deg); }
}

.fab-badge {
  position: absolute;
  top: -6px;
  right: -5px;
}

/* Bottom Sheet Drawer */
.drawer-backdrop {
  position: fixed;
  inset: 0;
  z-index: 60;
  background: rgba(2, 6, 23, 0.72);
  display: flex;
  align-items: flex-end;
  justify-content: center;
  padding: 12px;
}

.drawer-sheet {
  width: 100%;
  max-width: 520px;
  max-height: 76vh;
  display: flex;
  flex-direction: column;
  gap: 12px;
  padding: 16px 16px calc(16px + env(safe-area-inset-bottom));
  border-radius: 20px;
  background: #0b1220;
  border: 1px solid rgba(148, 163, 184, 0.24);
  box-shadow: 0 24px 60px rgba(0, 0, 0, 0.65);
}

.drawer-messages {
  max-height: 46vh;
  min-height: 160px;
}

.drawer-fade-enter-active,
.drawer-fade-leave-active {
  transition: opacity 0.18s ease;
}

.drawer-fade-enter-from,
.drawer-fade-leave-to {
  opacity: 0;
}

/* Shared Chat Card Styles */
.chat-card {
  padding: 16px;
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.chat-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
}

.chat-title-wrap {
  display: flex;
  align-items: baseline;
  gap: 8px;
}

.chat-title-wrap h3 {
  font-size: 15px;
}

.chat-count {
  font-size: 11px;
  color: var(--text-subtle);
}

.toggle-btn {
  padding: 5px 10px;
  font-size: 12px;
}

.unread-dot {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-width: 18px;
  height: 18px;
  padding: 0 5px;
  border-radius: 999px;
  background: #22c55e;
  color: #032116;
  font-size: 10px;
  font-weight: 800;
}

.chat-messages {
  max-height: 220px;
  min-height: 92px;
  overflow-y: auto;
  display: flex;
  flex-direction: column;
  gap: 8px;
  padding: 10px;
  border-radius: var(--radius-md);
  background: rgba(2, 6, 23, 0.55);
  border: 1px solid rgba(148, 163, 184, 0.12);
}

.chat-empty {
  font-size: 12.5px;
  color: var(--text-subtle);
  text-align: center;
  margin: auto 0;
}

.chat-item {
  display: flex;
  flex-direction: column;
  align-self: flex-start;
  max-width: 88%;
  padding: 7px 10px;
  border-radius: 10px;
  background: rgba(255, 255, 255, 0.06);
  border: 1px solid rgba(148, 163, 184, 0.14);
}

.chat-item.mine {
  align-self: flex-end;
  background: var(--accent-soft);
  border-color: rgba(34, 197, 94, 0.3);
}

.chat-item.system {
  align-self: center;
  max-width: 100%;
  background: transparent;
  border: none;
  padding: 2px 6px;
}

.system-text {
  font-size: 11px;
  color: var(--text-subtle);
  text-align: center;
}

.msg-meta {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-bottom: 2px;
}

.msg-sender {
  font-size: 11px;
  color: #cbd5e1;
}

.mine .msg-sender {
  color: #86efac;
}

.msg-time {
  font-size: 10px;
  color: var(--text-subtle);
}

.msg-text {
  font-size: 13px;
  color: var(--text);
  word-break: break-word;
  line-height: 1.4;
}

.chat-form {
  display: flex;
  gap: 8px;
}

.chat-form input {
  flex: 1;
  padding: 10px 12px;
  font-size: 13px;
}

.send-btn {
  padding: 10px 16px;
  font-size: 13px;
  flex-shrink: 0;
}

@media (max-width: 680px) {
  .chat-fab {
    top: 66px;
    right: 12px;
    padding: 8px 12px;
    font-size: 12px;
  }

  .drawer-backdrop {
    padding: 0;
  }

  .drawer-sheet {
    border-radius: 20px 20px 0 0;
    border-bottom: none;
  }
}
</style>
