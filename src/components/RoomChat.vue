<template>
  <aside class="glass chat-card" aria-label="Room group chat">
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
import { ref, computed, watch, nextTick } from 'vue'

const props = defineProps({
  messages: { type: Array, default: () => [] },
  viewerSeat: { type: Number, default: -1 },
  defaultOpen: { type: Boolean, default: true },
})

const emit = defineEmits(['send'])

const open = ref(props.defaultOpen)
const draft = ref('')
const unread = ref(0)
const listRef = ref(null)

const chatCount = computed(() =>
  props.messages.filter((m) => m.kind === 'chat').length
)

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

const toggleOpen = () => {
  open.value = !open.value
  if (open.value) {
    unread.value = 0
    scrollToBottom()
  }
}

watch(
  () => props.messages.length,
  (nextLen, prevLen) => {
    if (nextLen > prevLen) {
      if (open.value) {
        scrollToBottom()
      } else {
        unread.value += nextLen - prevLen
      }
    }
  }
)

const handleSend = () => {
  const clean = draft.value.trim()
  if (!clean) return
  emit('send', clean)
  draft.value = ''
}
</script>

<style scoped>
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
</style>
