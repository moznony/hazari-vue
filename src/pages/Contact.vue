<template>
  <div class="container">
    <div class="page-header">
      <h1>Contact Us</h1>
      <p>Questions, bug reports, or feature ideas? Reach out anytime.</p>
    </div>

    <div class="glass contact-card">
      <form class="form" novalidate @submit.prevent="send">
        <div class="field">
          <label for="contact-name">Your Name</label>
          <input
            id="contact-name"
            v-model="name"
            name="name"
            type="text"
            autocomplete="name"
            placeholder="Alex"
          />
        </div>

        <div class="field">
          <label for="contact-email">Email Address</label>
          <input
            id="contact-email"
            v-model="email"
            name="email"
            type="email"
            autocomplete="email"
            placeholder="you@example.com"
          />
        </div>

        <div class="field">
          <label for="contact-message">Message</label>
          <textarea
            id="contact-message"
            v-model="message"
            name="message"
            placeholder="How can we help?"
          ></textarea>
        </div>

        <p v-if="errorMsg" class="form-error" role="alert">{{ errorMsg }}</p>

        <button type="submit" class="btn-block">Send Message</button>
      </form>

      <div class="contact-meta">
        <p>Direct email: <a href="mailto:gamedroid168@gmail.com">gamedroid168@gmail.com</a></p>
        <p class="response-note">We typically reply within 1–3 business days.</p>
      </div>

      <div class="quick">
        <a :href="mailtoLink">Open Mail App</a>
        <span class="dot" aria-hidden="true">·</span>
        <a :href="whatsappLink" target="_blank" rel="noopener noreferrer">WhatsApp</a>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, computed } from 'vue'

const name = ref('')
const email = ref('')
const message = ref('')
const errorMsg = ref('')

const emailTo = 'gamedroid168@gmail.com'

const mailtoLink = computed(() => {
  const subject = encodeURIComponent('Contact from Hazari Tracker')
  const body = encodeURIComponent(
    `Name: ${name.value}\nEmail: ${email.value}\n\n${message.value}`
  )
  return `mailto:${emailTo}?subject=${subject}&body=${body}`
})

const whatsappLink = computed(() => {
  const text = encodeURIComponent(
    'Hey! I want to contact you regarding Hazari Tracker.'
  )
  return `https://wa.me/?text=${text}`
})

const send = () => {
  errorMsg.value = ''

  if (!name.value.trim() || !message.value.trim()) {
    errorMsg.value = 'Please enter your name and message before sending.'
    return
  }

  window.location.href = mailtoLink.value
}
</script>

<style scoped>
.form {
  display: flex;
  flex-direction: column;
  gap: 14px;
}

.field {
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.field label {
  font-size: 13px;
  font-weight: 500;
  color: #cbd5e1;
}

textarea {
  min-height: 112px;
  resize: vertical;
}

.contact-meta {
  margin-top: 18px;
  padding-top: 14px;
  border-top: 1px solid var(--border);
  text-align: center;
  font-size: 13px;
  color: #cbd5e1;
}

.contact-meta a {
  color: #4ade80;
  font-weight: 600;
  text-decoration: none;
}

.contact-meta a:hover {
  text-decoration: underline;
}

.response-note {
  font-size: 12px;
  color: var(--text-subtle);
  margin-top: 4px;
}

.quick {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 10px;
  margin-top: 12px;
}

.quick a {
  text-decoration: none;
  color: #4ade80;
  font-size: 13px;
  font-weight: 500;
}

.quick a:hover {
  text-decoration: underline;
}

.dot {
  color: var(--text-subtle);
}
</style>
