<template>
  <div class="container container-wide guides-page">
    <div class="page-header">
      <h1>Hazari &amp; Card Game Guides</h1>
      <p>
        Original strategy, exact probability breakdowns, regional rules, and South Asian card-game
        guides — written for real tables, free of clutter.
      </p>
    </div>

    <section class="glass controls-card" aria-label="Filter guides">
      <div class="search-wrap">
        <label for="guides-search" class="sr-only">Search guides</label>
        <input
          id="guides-search"
          v-model="query"
          name="guides_search"
          type="search"
          autocomplete="off"
          placeholder="Search topics (e.g. Group 4, Troy, Call Break, A-2-3)..."
        />
      </div>

      <div class="category-pills" role="group" aria-label="Filter by category">
        <button
          v-for="cat in GUIDE_CATEGORIES"
          :key="cat"
          type="button"
          class="cat-pill"
          :class="{ active: activeCategory === cat }"
          :aria-pressed="activeCategory === cat"
          @click="activeCategory = cat"
        >
          {{ cat }}
        </button>
      </div>

      <p class="result-meta">
        Showing {{ filteredGuides.length }} of {{ GUIDES.length }} guides
      </p>
    </section>

    <div v-if="filteredGuides.length" class="guides-grid">
      <router-link
        v-for="guide in filteredGuides"
        :key="guide.slug"
        :to="`/guides/${guide.slug}`"
        class="glass guide-card"
      >
        <div class="guide-card-top">
          <span class="cat-badge">{{ guide.category }}</span>
          <span class="read-time">{{ guide.readTime }}</span>
        </div>
        <h2>{{ guide.title }}</h2>
        <p>{{ guide.summary }}</p>
        <span class="read-more">Read guide →</span>
      </router-link>
    </div>

    <div v-else class="glass empty-state">
      <p>No guides matched your search.</p>
      <button type="button" class="btn-secondary" @click="resetFilters">Show All Guides</button>
    </div>

    <section class="glass quick-links" aria-label="Jump to app tools">
      <h2>Ready to Put It Into Practice?</h2>
      <p>
        Explore our full reference sheet, practice manual 3-3-3-4 arranging solo, or open a
        private token room with real friends — strictly free and recreational.
      </p>
      <div class="cta-row">
        <router-link to="/rules" class="cta-secondary">Quick Rules Sheet</router-link>
        <router-link to="/play" class="cta-link">Play vs Bots</router-link>
        <router-link to="/room" class="cta-secondary">Friend Rooms</router-link>
        <router-link to="/" class="cta-secondary">Score Tracker</router-link>
      </div>
    </section>

    <EzoicAd :id="105" />
  </div>
</template>

<script setup>
import { ref, computed } from 'vue'
import { GUIDE_CATEGORIES, GUIDES } from '../data/guides'
import EzoicAd from '../components/EzoicAd.vue'

const activeCategory = ref('All')
const query = ref('')

const filteredGuides = computed(() => {
  const q = query.value.trim().toLowerCase()
  return GUIDES.filter((guide) => {
    const matchesCat = activeCategory.value === 'All' || guide.category === activeCategory.value
    if (!matchesCat) return false
    if (!q) return true
    const haystack = [
      guide.title,
      guide.summary,
      guide.category,
      ...guide.sections.map((s) => s.heading),
    ]
      .join(' ')
      .toLowerCase()
    return haystack.includes(q)
  })
})

const resetFilters = () => {
  activeCategory.value = 'All'
  query.value = ''
}
</script>

<style scoped>
.guides-page {
  max-width: 820px;
}

.controls-card {
  padding: 18px;
  margin-bottom: 18px;
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.category-pills {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}

.cat-pill {
  padding: 7px 12px;
  font-size: 12.5px;
  font-weight: 600;
  border-radius: 999px;
  background: rgba(255, 255, 255, 0.05);
  border: 1px solid var(--border);
  color: var(--text-muted);
}

.cat-pill:hover:not(:disabled) {
  color: var(--text);
  background: rgba(255, 255, 255, 0.09);
  box-shadow: none;
}

.cat-pill.active {
  background: linear-gradient(135deg, #22c55e, #10b981);
  border-color: transparent;
  color: #032116;
}

.result-meta {
  font-size: 12px;
  color: var(--text-subtle);
}

.guides-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 14px;
}

.guide-card {
  padding: 20px;
  text-decoration: none;
  display: flex;
  flex-direction: column;
  gap: 10px;
  transition: transform 0.16s ease, border-color 0.16s ease;
}

.guide-card:hover {
  transform: translateY(-2px);
  border-color: rgba(34, 197, 94, 0.42);
}

.guide-card-top {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}

.cat-badge {
  font-size: 11px;
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 0.04em;
  color: #4ade80;
  background: var(--accent-soft);
  border: 1px solid rgba(34, 197, 94, 0.28);
  padding: 3px 8px;
  border-radius: 999px;
}

.read-time {
  font-size: 11.5px;
  color: var(--text-subtle);
}

.guide-card h2 {
  font-size: 16.5px;
  line-height: 1.32;
  color: var(--text);
}

.guide-card p {
  font-size: 13.5px;
  line-height: 1.55;
  color: var(--text-muted);
  flex: 1;
}

.read-more {
  font-size: 12.5px;
  font-weight: 600;
  color: #4ade80;
  margin-top: 2px;
}

.empty-state {
  text-align: center;
  padding: 32px 20px;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 12px;
  color: var(--text-muted);
}

.quick-links {
  margin-top: 20px;
  padding: 22px;
}

.quick-links h2 {
  font-size: 18px;
  margin-bottom: 6px;
}

.quick-links p {
  font-size: 13.5px;
  color: var(--text-muted);
  margin-bottom: 16px;
}

.cta-row {
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
}

.cta-link,
.cta-secondary {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  padding: 10px 16px;
  border-radius: var(--radius-md);
  font-size: 13.5px;
  font-weight: 600;
  text-decoration: none;
  transition: transform 0.15s ease;
}

.cta-link {
  background: linear-gradient(135deg, #22c55e, #10b981);
  color: #032116;
}

.cta-secondary {
  background: rgba(255, 255, 255, 0.06);
  border: 1px solid var(--border);
  color: var(--text);
}

.cta-link:hover,
.cta-secondary:hover {
  transform: translateY(-1px);
}

@media (max-width: 680px) {
  .guides-grid {
    grid-template-columns: 1fr;
  }
}
</style>
