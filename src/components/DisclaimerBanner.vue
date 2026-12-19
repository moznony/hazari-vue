<template>
  <aside class="disclaimer" :class="{ compact }" role="note" aria-label="Recreational play disclaimer">
    <span class="disclaimer-icon" aria-hidden="true">☮</span>
    <p>
      <strong>Strictly for casual fun &amp; relaxation</strong> — built to help unwind from
      boredom, everyday stress, and loneliness through friendly play.
      <strong>No real-money gambling, wagering, or cash prizes.</strong>
      Not a medical or mental-health service.
    </p>
  </aside>
</template>

<script setup>
defineProps({
  compact: { type: Boolean, default: false },
})
</script>

<style scoped>
.disclaimer {
  display: flex;
  align-items: flex-start;
  gap: 10px;
  padding: 12px 14px;
  border-radius: var(--radius-md);
  background: rgba(148, 163, 184, 0.08);
  border: 1px solid rgba(148, 163, 184, 0.2);
  color: #cbd5e1;
  font-size: 12.5px;
  line-height: 1.5;
}

.disclaimer.compact {
  padding: 9px 12px;
  font-size: 12px;
}

.disclaimer-icon {
  flex-shrink: 0;
  font-size: 15px;
  line-height: 1.3;
  color: #4ade80;
}

.disclaimer strong {
  color: var(--text);
  font-weight: 600;
}
</style>
