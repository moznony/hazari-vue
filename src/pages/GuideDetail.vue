<template>
  <div class="container container-wide guide-detail-page">
    <template v-if="guide">
      <nav class="breadcrumb" aria-label="Breadcrumb">
        <router-link to="/">Home</router-link>
        <span aria-hidden="true">/</span>
        <router-link to="/guides">Guides</router-link>
        <span aria-hidden="true">/</span>
        <span class="crumb-current">{{ guide.category }}</span>
      </nav>

      <article class="glass legal-card article-card">
        <div class="article-meta">
          <span class="cat-badge">{{ guide.category }}</span>
          <span>{{ guide.readTime }}</span>
          <span aria-hidden="true">·</span>
          <time :datetime="guide.published">{{ formattedDate }}</time>
        </div>

        <h1>{{ guide.title }}</h1>
        <p class="lead">{{ guide.summary }}</p>

        <nav v-if="guide.sections.length > 2" class="toc" aria-label="On this page">
          <strong>In this guide</strong>
          <ul>
            <li v-for="section in guide.sections" :key="section.id">
              <a :href="`#${section.id}`">{{ section.heading }}</a>
            </li>
          </ul>
        </nav>

        <EzoicAd :id="111" />

        <section
          v-for="section in guide.sections"
          :id="section.id"
          :key="section.id"
          class="article-section"
        >
          <h2>{{ section.heading }}</h2>

          <p v-for="(para, idx) in section.paragraphs || []" :key="`p-${idx}`">
            {{ para }}
          </p>

          <div v-if="section.table" class="table-wrap">
            <table class="rules-table">
              <thead>
                <tr>
                  <th v-for="header in section.table.headers" :key="header">
                    {{ header }}
                  </th>
                </tr>
              </thead>
              <tbody>
                <tr v-for="(row, rIdx) in section.table.rows" :key="rIdx">
                  <td v-for="(cell, cIdx) in row" :key="cIdx">
                    {{ cell }}
                  </td>
                </tr>
              </tbody>
            </table>
          </div>

          <ul v-if="section.bullets">
            <li v-for="(item, idx) in section.bullets" :key="`b-${idx}`">
              <template v-if="typeof item === 'string'">{{ item }}</template>
              <template v-else>
                <strong>{{ item.lead }}</strong> {{ item.text }}
              </template>
            </li>
          </ul>

          <ol v-if="section.ordered" class="steps-list">
            <li v-for="(step, idx) in section.ordered" :key="`o-${idx}`">
              {{ step }}
            </li>
          </ol>

          <div v-if="section.callout" class="callout" :class="`tone-${section.callout.tone || 'info'}`">
            <strong>{{ section.callout.title }}</strong>
            <p>{{ section.callout.text }}</p>
          </div>
        </section>

        <div class="article-footer">
          <div class="cta-row">
            <router-link to="/play" class="cta-link">Play vs Bots</router-link>
            <router-link to="/room" class="cta-secondary">Friend Rooms</router-link>
            <router-link to="/" class="cta-secondary">Score Tracker</router-link>
            <router-link to="/guides" class="cta-secondary">All Guides</router-link>
          </div>
        </div>
      </article>

      <section v-if="related.length" class="related-section" aria-label="Related guides">
        <h2 class="related-heading">Related Guides</h2>
        <div class="related-grid">
          <router-link
            v-for="item in related"
            :key="item.slug"
            :to="`/guides/${item.slug}`"
            class="glass related-card"
          >
            <span class="cat-badge">{{ item.category }}</span>
            <h3>{{ item.title }}</h3>
            <span class="read-more">{{ item.readTime }} →</span>
          </router-link>
        </div>
      </section>

      <EzoicAd :id="105" />
    </template>

    <div v-else class="glass not-found">
      <h1>Guide Not Found</h1>
      <p>The guide you requested does not exist or may have moved.</p>
      <router-link to="/guides" class="cta-link">Browse All Guides</router-link>
    </div>
  </div>
</template>

<script setup>
import { computed } from 'vue'
import { useRoute } from 'vue-router'
import { getGuideBySlug, getRelatedGuides } from '../data/guides'
import EzoicAd from '../components/EzoicAd.vue'

const route = useRoute()

const guide = computed(() => getGuideBySlug(String(route.params.slug || '')))
const related = computed(() => (guide.value ? getRelatedGuides(guide.value, 3) : []))

const formattedDate = computed(() => {
  if (!guide.value?.published) return ''
  const [y, m, d] = guide.value.published.split('-').map(Number)
  const months = [
    'January', 'February', 'March', 'April', 'May', 'June',
    'July', 'August', 'September', 'October', 'November', 'December',
  ]
  return `${months[(m || 1) - 1]} ${d}, ${y}`
})
</script>

<style scoped>
.guide-detail-page {
  max-width: 760px;
}

.breadcrumb {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px;
  font-size: 12.5px;
  color: var(--text-subtle);
  margin-bottom: 14px;
}

.breadcrumb a {
  color: #4ade80;
  text-decoration: none;
}

.breadcrumb a:hover {
  text-decoration: underline;
}

.crumb-current {
  color: var(--text-muted);
}

.article-card {
  padding: 28px;
}

.article-meta {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px;
  font-size: 12.5px;
  color: var(--text-subtle);
  margin-bottom: 12px;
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

.toc {
  margin: 18px 0 22px;
  padding: 14px 16px;
  border-radius: var(--radius-md);
  background: rgba(255, 255, 255, 0.03);
  border: 1px solid var(--border);
}

.toc strong {
  display: block;
  font-size: 12px;
  text-transform: uppercase;
  letter-spacing: 0.05em;
  color: var(--text-muted);
  margin-bottom: 8px;
}

.toc ul {
  margin: 0;
  padding-left: 18px;
}

.toc li {
  margin: 4px 0;
  font-size: 13.5px;
}

.toc a {
  color: #cbd5e1;
  text-decoration: none;
}

.toc a:hover {
  color: #4ade80;
  text-decoration: underline;
}

.article-section {
  scroll-margin-top: 76px;
  margin-top: 22px;
}

.article-section h2 {
  font-size: 18.5px;
  margin-top: 0;
  margin-bottom: 10px;
}

.article-section p + p {
  margin-top: 10px;
}

.table-wrap {
  overflow-x: auto;
  margin: 14px 0;
}

.rules-table {
  width: 100%;
  border-collapse: collapse;
  font-size: 13.5px;
}

.rules-table th,
.rules-table td {
  text-align: left;
  padding: 10px 12px;
  border-bottom: 1px solid var(--border);
  color: #cbd5e1;
}

.rules-table th {
  font-size: 11.5px;
  text-transform: uppercase;
  letter-spacing: 0.04em;
  color: var(--text-muted);
  background: rgba(255, 255, 255, 0.035);
}

.steps-list {
  padding-left: 20px;
  margin: 10px 0;
}

.steps-list li {
  margin: 8px 0;
}

.callout {
  margin-top: 14px;
  padding: 13px 15px;
  border-radius: var(--radius-sm);
  border: 1px solid rgba(59, 130, 246, 0.3);
  background: rgba(59, 130, 246, 0.09);
}

.callout.tone-tip {
  border-color: rgba(34, 197, 94, 0.3);
  background: rgba(34, 197, 94, 0.09);
}

.callout.tone-warn {
  border-color: rgba(245, 158, 11, 0.32);
  background: rgba(245, 158, 11, 0.09);
}

.callout strong {
  display: block;
  font-size: 12.5px;
  text-transform: uppercase;
  letter-spacing: 0.04em;
  color: #f1f5f9;
  margin-bottom: 4px;
}

.callout p {
  font-size: 13.5px;
  margin: 0;
}

.article-footer {
  margin-top: 28px;
  padding-top: 18px;
  border-top: 1px solid var(--border);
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

.related-section {
  margin-top: 24px;
}

.related-heading {
  font-size: 17px;
  margin-bottom: 12px;
}

.related-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 12px;
}

.related-card {
  padding: 16px;
  text-decoration: none;
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 8px;
  transition: transform 0.15s ease, border-color 0.15s ease;
}

.related-card:hover {
  transform: translateY(-2px);
  border-color: rgba(34, 197, 94, 0.42);
}

.related-card h3 {
  font-size: 14px;
  line-height: 1.35;
  color: var(--text);
  flex: 1;
}

.read-more {
  font-size: 12px;
  font-weight: 600;
  color: #4ade80;
}

.not-found {
  text-align: center;
  padding: 36px 24px;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 12px;
}

@media (max-width: 680px) {
  .article-card {
    padding: 20px;
  }

  .related-grid {
    grid-template-columns: 1fr;
  }
}
</style>
