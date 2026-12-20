<template>
  <!-- Subtle OTA Update Ready Toast -->
  <transition name="pwa-slide">
    <div v-if="needRefresh" class="pwa-toast update-toast" role="status" aria-live="polite">
      <span>New version available!</span>
      <button type="button" class="toast-action" @click="applyUpdate">Update</button>
      <button type="button" class="toast-close" aria-label="Dismiss update" @click="needRefresh = false">×</button>
    </div>
  </transition>

  <!-- Subtle Install App Banner (only when not installed & not dismissed) -->
  <transition name="pwa-slide">
    <div v-if="showInstallBanner && !needRefresh" class="pwa-toast install-toast" role="complementary" aria-label="Install Hazari App">
      <div class="install-copy">
        <strong>Install Hazari App</strong>
        <span>Fullscreen mode — no browser bar</span>
      </div>
      <button type="button" class="toast-action" @click="handleInstall">Install</button>
      <button type="button" class="toast-close" aria-label="Dismiss install prompt" @click="dismissInstall">×</button>
    </div>
  </transition>

  <!-- iOS Safari Add-to-Home-Screen Helper -->
  <div v-if="showIosTip" class="ios-backdrop" @click="showIosTip = false">
    <div class="ios-card" role="dialog" aria-modal="true" aria-label="Add to Home Screen" @click.stop>
      <h3>Install on iPhone / iPad</h3>
      <p>
        Tap the <strong>Share</strong> icon in Safari, then choose
        <strong>Add to Home Screen</strong> to play fullscreen with automatic updates.
      </p>
      <button type="button" class="btn-block" @click="showIosTip = false">Got it</button>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted, onBeforeUnmount } from 'vue'
import { useRegisterSW } from 'virtual:pwa-register/vue'

const DISMISS_KEY = 'hazari_install_dismissed_v1'

const { needRefresh, updateServiceWorker } = useRegisterSW({
  onRegisteredSW(_swUrl, registration) {
    if (!registration) return
    // Check for OTA updates periodically while the app stays open
    setInterval(() => {
      registration.update().catch(() => {})
    }, 60 * 60 * 1000)
  },
})

const showInstallBanner = ref(false)
const showIosTip = ref(false)
let deferredPrompt = null

const isStandalone = () => {
  if (typeof window === 'undefined') return false
  return (
    window.matchMedia?.('(display-mode: standalone)').matches ||
    window.navigator.standalone === true
  )
}

const isIosSafari = () => {
  if (typeof navigator === 'undefined') return false
  const ua = navigator.userAgent.toLowerCase()
  const isIos = /iphone|ipad|ipod/.test(ua)
  const isSafari = /safari/.test(ua) && !/crios|fxios|edgios|brave/.test(ua)
  return isIos && isSafari
}

const wasDismissed = () => {
  try {
    return localStorage.getItem(DISMISS_KEY) === '1'
  } catch {
    return false
  }
}

const onBeforeInstallPrompt = (event) => {
  event.preventDefault()
  deferredPrompt = event
  if (!isStandalone() && !wasDismissed()) {
    showInstallBanner.value = true
  }
}

const onAppInstalled = () => {
  deferredPrompt = null
  showInstallBanner.value = false
  showIosTip.value = false
}

const handleInstall = async () => {
  if (deferredPrompt) {
    deferredPrompt.prompt()
    try {
      await deferredPrompt.userChoice
    } catch {
      // Ignore
    }
    deferredPrompt = null
    showInstallBanner.value = false
    return
  }

  if (isIosSafari()) {
    showIosTip.value = true
    showInstallBanner.value = false
  }
}

const dismissInstall = () => {
  showInstallBanner.value = false
  try {
    localStorage.setItem(DISMISS_KEY, '1')
  } catch {
    // Ignore
  }
}

const applyUpdate = () => {
  updateServiceWorker(true)
}

onMounted(() => {
  if (isStandalone() || wasDismissed()) return
  window.addEventListener('beforeinstallprompt', onBeforeInstallPrompt)
  window.addEventListener('appinstalled', onAppInstalled)

  if (isIosSafari()) {
    showInstallBanner.value = true
  }
})

onBeforeUnmount(() => {
  window.removeEventListener('beforeinstallprompt', onBeforeInstallPrompt)
  window.removeEventListener('appinstalled', onAppInstalled)
})
</script>

<style scoped>
.pwa-toast {
  position: fixed;
  left: 50%;
  bottom: max(14px, env(safe-area-inset-bottom));
  transform: translateX(-50%);
  z-index: 70;
  width: min(calc(100% - 24px), 420px);
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  padding: 10px 12px;
  border-radius: 14px;
  background: #0b1324;
  border: 1px solid rgba(34, 197, 94, 0.45);
  box-shadow: 0 14px 36px rgba(0, 0, 0, 0.55);
  font-size: 13px;
  color: var(--text);
}

.install-copy {
  display: flex;
  flex-direction: column;
  line-height: 1.25;
  min-width: 0;
}

.install-copy strong {
  font-size: 13px;
}

.install-copy span {
  font-size: 11px;
  color: var(--text-muted);
}

.toast-action {
  padding: 7px 13px;
  font-size: 12.5px;
  font-weight: 700;
  border-radius: 9px;
  flex-shrink: 0;
}

.toast-close {
  width: 28px;
  height: 28px;
  padding: 0;
  font-size: 18px;
  line-height: 1;
  background: rgba(255, 255, 255, 0.08);
  color: var(--text-muted);
  border-radius: 8px;
  flex-shrink: 0;
}

.toast-close:hover:not(:disabled) {
  background: rgba(255, 255, 255, 0.14);
  color: var(--text);
  box-shadow: none;
  transform: none;
}

.ios-backdrop {
  position: fixed;
  inset: 0;
  z-index: 80;
  background: rgba(2, 6, 23, 0.75);
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 20px;
}

.ios-card {
  width: 100%;
  max-width: 340px;
  padding: 22px;
  border-radius: 18px;
  background: #0b1324;
  border: 1px solid rgba(148, 163, 184, 0.24);
  text-align: center;
}

.ios-card h3 {
  font-size: 18px;
  margin-bottom: 8px;
}

.ios-card p {
  font-size: 13.5px;
  color: #cbd5e1;
  line-height: 1.55;
  margin-bottom: 16px;
}

.pwa-slide-enter-active,
.pwa-slide-leave-active {
  transition: opacity 0.2s ease, transform 0.2s ease;
}

.pwa-slide-enter-from,
.pwa-slide-leave-to {
  opacity: 0;
  transform: translate(-50%, 16px);
}
</style>
