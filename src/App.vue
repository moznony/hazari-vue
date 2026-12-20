<template>
  <div class="app-shell">
    <Navbar />
    <main class="app-main">
      <router-view />
    </main>
    <Footer />
    <InstallPrompt />
  </div>
</template>

<script setup>
import Navbar from './components/Navbar.vue'
import Footer from './pages/Footer.vue'
import InstallPrompt from './components/InstallPrompt.vue'
</script>
