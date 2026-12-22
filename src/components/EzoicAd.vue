<template>
  <div v-if="isEnabled" class="ezoic-slot" :data-placeholder-id="id">
    <div :id="`ezoic-pub-ad-placeholder-${id}`"></div>
  </div>
</template>

<script setup>
import { onMounted, onBeforeUnmount } from 'vue'

const props = defineProps({
  id: { type: Number, required: true },
})

// Disabled until Ezoic approves the site (enable via VITE_EZOIC_ENABLED=true).
const isEnabled = import.meta.env.PROD && import.meta.env.VITE_EZOIC_ENABLED === 'true'

onMounted(() => {
  if (!isEnabled || typeof window === 'undefined') return
  window.ezstandalone = window.ezstandalone || {}
  window.ezstandalone.cmd = window.ezstandalone.cmd || []
  window.ezstandalone.cmd.push(() => {
    if (typeof window.ezstandalone.showAds === 'function') {
      window.ezstandalone.showAds(props.id)
    }
  })
})

onBeforeUnmount(() => {
  if (!isEnabled || typeof window === 'undefined') return
  window.ezstandalone = window.ezstandalone || {}
  window.ezstandalone.cmd = window.ezstandalone.cmd || []
  window.ezstandalone.cmd.push(() => {
    if (typeof window.ezstandalone.destroyPlaceholders === 'function') {
      window.ezstandalone.destroyPlaceholders(props.id)
    }
  })
})
</script>

<style scoped>
.ezoic-slot {
  width: 100%;
  margin: 16px auto;
  text-align: center;
  overflow: hidden;
}
</style>
