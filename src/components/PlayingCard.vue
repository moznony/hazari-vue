<template>
  <button
    v-if="interactive"
    type="button"
    class="playing-card"
    :class="cardClasses"
    :draggable="!faceDown"
    :aria-pressed="selected"
    :aria-label="ariaLabel"
    @click.stop="$emit('select', card)"
    @dragstart="onDragStart"
    @dragend="$emit('drag-end')"
    @dragover.prevent
    @drop.prevent.stop="$emit('drop-on', card)"
  >
    <span v-if="faceDown" class="card-back" aria-hidden="true"></span>
    <template v-else>
      <span class="corner top">
        <span class="rank">{{ card.label }}</span>
        <span class="suit">{{ suitSymbol }}</span>
      </span>
      <span class="center-pip" aria-hidden="true">{{ suitSymbol }}</span>
      <span class="pts-tag" aria-hidden="true">{{ card.points }}</span>
    </template>
  </button>

  <div v-else class="playing-card static" :class="cardClasses" :aria-label="ariaLabel">
    <span v-if="faceDown" class="card-back" aria-hidden="true"></span>
    <template v-else>
      <span class="corner top">
        <span class="rank">{{ card.label }}</span>
        <span class="suit">{{ suitSymbol }}</span>
      </span>
      <span class="center-pip" aria-hidden="true">{{ suitSymbol }}</span>
      <span class="pts-tag" aria-hidden="true">{{ card.points }}</span>
    </template>
  </div>
</template>

<script setup>
import { computed } from 'vue'
import { SUIT_SYMBOLS } from '../game/deck.js'

const props = defineProps({
  card: { type: Object, required: true },
  selected: { type: Boolean, default: false },
  dragging: { type: Boolean, default: false },
  muted: { type: Boolean, default: false },
  highlight: { type: Boolean, default: false },
  faceDown: { type: Boolean, default: false },
  small: { type: Boolean, default: false },
  interactive: { type: Boolean, default: true },
})

const emit = defineEmits(['select', 'drag-start', 'drag-end', 'drop-on'])

const suitSymbol = computed(() => SUIT_SYMBOLS[props.card.suit] || '')
const isRed = computed(() => props.card.suit === 'H' || props.card.suit === 'D')

const suitNames = { S: 'Spades', H: 'Hearts', D: 'Diamonds', C: 'Clubs' }
const ariaLabel = computed(() =>
  props.faceDown
    ? 'Face-down card'
    : `${props.card.label} of ${suitNames[props.card.suit]}, ${props.card.points} points`
)

const cardClasses = computed(() => ({
  red: isRed.value,
  black: !isRed.value,
  selected: props.selected,
  dragging: props.dragging,
  muted: props.muted,
  highlight: props.highlight,
  small: props.small,
  'is-back': props.faceDown,
}))

const onDragStart = (event) => {
  if (props.faceDown) {
    event.preventDefault()
    return
  }
  if (event.dataTransfer) {
    event.dataTransfer.effectAllowed = 'move'
    event.dataTransfer.setData('text/plain', props.card.id)
  }
  emit('drag-start', props.card)
}
</script>

<style scoped>
.playing-card {
  position: relative;
  display: inline-flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  width: 58px;
  height: 82px;
  padding: 5px;
  border-radius: 10px;
  background: linear-gradient(180deg, #ffffff 0%, #f1f5f9 100%);
  border: 1.5px solid #cbd5e1;
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.28);
  color: #0f172a;
  font-family: inherit;
  user-select: none;
  flex-shrink: 0;
  cursor: grab;
  transition: transform 0.14s ease, box-shadow 0.14s ease, border-color 0.14s ease, opacity 0.14s ease;
}

.playing-card:active:not(.static) {
  cursor: grabbing;
}

.playing-card.red {
  color: #dc2626;
}

.playing-card.black {
  color: #0f172a;
}

.playing-card.small {
  width: 46px;
  height: 66px;
  border-radius: 8px;
  padding: 4px;
}

.playing-card:not(.static):hover {
  transform: translateY(-3px);
  box-shadow: 0 8px 18px rgba(0, 0, 0, 0.36);
}

.playing-card.selected {
  transform: translateY(-9px);
  border-color: #22c55e;
  box-shadow: 0 0 0 3px rgba(34, 197, 94, 0.38), 0 10px 22px rgba(0, 0, 0, 0.42);
  z-index: 4;
}

.playing-card.dragging {
  opacity: 0.45;
  transform: scale(0.95);
}

.playing-card.highlight {
  border-color: #22c55e;
  box-shadow: 0 0 0 2px rgba(34, 197, 94, 0.32), 0 4px 12px rgba(0, 0, 0, 0.28);
}

.playing-card.muted {
  opacity: 0.58;
  border-style: dashed;
}

.playing-card.is-back {
  background: linear-gradient(135deg, #065f46, #064e3b);
  border-color: rgba(74, 222, 128, 0.45);
}

.card-back {
  width: 100%;
  height: 100%;
  border-radius: 6px;
  border: 1px solid rgba(167, 243, 208, 0.32);
  background-image:
    repeating-linear-gradient(
      45deg,
      rgba(74, 222, 128, 0.14) 0,
      rgba(74, 222, 128, 0.14) 4px,
      transparent 4px,
      transparent 8px
    );
}

.corner {
  position: absolute;
  top: 4px;
  left: 5px;
  display: flex;
  flex-direction: column;
  align-items: center;
  line-height: 1;
  pointer-events: none;
}

.rank {
  font-size: 13px;
  font-weight: 800;
  letter-spacing: -0.04em;
}

.small .rank {
  font-size: 11px;
}

.suit {
  font-size: 11px;
  margin-top: 1px;
}

.small .suit {
  font-size: 9px;
}

.center-pip {
  font-size: 22px;
  line-height: 1;
  margin-top: 8px;
  pointer-events: none;
}

.small .center-pip {
  font-size: 17px;
  margin-top: 6px;
}

.pts-tag {
  position: absolute;
  bottom: 3px;
  right: 4px;
  font-size: 9px;
  font-weight: 700;
  color: #475569;
  background: rgba(15, 23, 42, 0.08);
  padding: 1px 4px;
  border-radius: 4px;
  line-height: 1.2;
  pointer-events: none;
}

.small .pts-tag {
  display: none;
}

.playing-card.static {
  cursor: default;
}

@media (max-width: 480px) {
  .playing-card:not(.small) {
    width: 50px;
    height: 72px;
  }

  .playing-card:not(.small) .center-pip {
    font-size: 19px;
  }
}
</style>
