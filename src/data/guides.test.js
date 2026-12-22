import { describe, expect, it } from 'vitest'
import { GUIDE_CATEGORIES, GUIDES, getGuideBySlug, getRelatedGuides } from './guides'

function countWords(guide) {
  const chunks = [guide.title, guide.summary]
  for (const s of guide.sections) {
    chunks.push(s.heading)
    for (const p of s.paragraphs || []) chunks.push(p)
    for (const o of s.ordered || []) chunks.push(o)
    for (const b of s.bullets || []) {
      chunks.push(typeof b === 'string' ? b : `${b.lead} ${b.text}`)
    }
    if (s.table) {
      chunks.push(...s.table.headers)
      for (const row of s.table.rows) chunks.push(...row)
    }
    if (s.callout) {
      chunks.push(s.callout.title, s.callout.text)
    }
  }
  return chunks.join(' ').trim().split(/\s+/).length
}

describe('guides data integrity', () => {
  it('contains 12 unique, substantial guides with valid categories and links', () => {
    expect(GUIDES).toHaveLength(12)

    const slugs = new Set()
    for (const guide of GUIDES) {
      expect(guide.slug).toMatch(/^[a-z0-9-]+$/)
      expect(slugs.has(guide.slug)).toBe(false)
      slugs.add(guide.slug)

      expect(GUIDE_CATEGORIES).toContain(guide.category)
      expect(guide.metaDescription.length).toBeGreaterThanOrEqual(80)
      expect(guide.sections.length).toBeGreaterThanOrEqual(3)

      const words = countWords(guide)
      expect(words, `${guide.slug} word count (${words})`).toBeGreaterThanOrEqual(400)

      expect(getGuideBySlug(guide.slug)).toBe(guide)
    }

    for (const guide of GUIDES) {
      const related = getRelatedGuides(guide, 3)
      expect(related.length).toBe(guide.relatedSlugs.length)
      for (const slug of guide.relatedSlugs) {
        expect(slugs.has(slug), `${guide.slug} -> missing related slug ${slug}`).toBe(true)
      }
    }
  })
})
