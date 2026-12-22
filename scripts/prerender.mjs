import fs from 'node:fs'
import path from 'node:path'
import crypto from 'node:crypto'
import { fileURLToPath } from 'node:url'
import { GUIDES, getRelatedGuides } from '../src/data/guides.js'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const rootDir = path.resolve(__dirname, '..')
const distDir = path.join(rootDir, 'dist')
const publicDir = path.join(rootDir, 'public')
const SITE_URL = 'https://www.score1k.xyz'
const TODAY = '2026-12-22'

function escapeHtml(value) {
  return String(value ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;')
}

function formatDate(iso) {
  const [y, m, d] = iso.split('-').map(Number)
  const months = [
    'January', 'February', 'March', 'April', 'May', 'June',
    'July', 'August', 'September', 'October', 'November', 'December',
  ]
  return `${months[(m || 1) - 1]} ${d}, ${y}`
}

function shellWrap(innerHtml) {
  return `<div class="app-shell">
  <header class="site-header" style="background:#050911;border-bottom:1px solid rgba(148,163,184,0.16);padding:12px 20px;">
    <div style="max-width:960px;margin:0 auto;display:flex;align-items:center;justify-content:space-between;gap:12px;">
      <a href="/" style="color:#f1f5f9;font-weight:800;text-decoration:none;">Hazari Tracker &amp; Play</a>
      <nav aria-label="Primary Navigation" style="display:flex;gap:14px;font-size:13px;">
        <a href="/" style="color:#94a3b8;text-decoration:none;">Tracker</a>
        <a href="/play" style="color:#94a3b8;text-decoration:none;">Play</a>
        <a href="/room" style="color:#94a3b8;text-decoration:none;">Rooms</a>
        <a href="/guides" style="color:#4ade80;text-decoration:none;">Guides</a>
      </nav>
    </div>
  </header>
  <main class="app-main">
    ${innerHtml}
  </main>
  <footer class="footer" style="border-top:1px solid rgba(148,163,184,0.14);padding:18px 20px;font-size:12.5px;color:#94a3b8;">
    <div style="max-width:960px;margin:0 auto;display:flex;flex-direction:column;gap:8px;">
      <nav aria-label="Footer Navigation" style="display:flex;flex-wrap:wrap;gap:14px;">
        <a href="/guides" style="color:#94a3b8;">Guides</a>
        <a href="/rules" style="color:#94a3b8;">Rules</a>
        <a href="/about" style="color:#94a3b8;">About</a>
        <a href="/privacy" style="color:#94a3b8;">Privacy</a>
        <a href="/terms" style="color:#94a3b8;">Terms</a>
        <a href="/contact" style="color:#94a3b8;">Contact</a>
      </nav>
      <p>Strictly for casual fun, relaxation, and friendly connection. No real-money gambling, wagering, or cash prizes.</p>
    </div>
  </footer>
</div>`
}

function renderSection(section) {
  const parts = [`<section id="${escapeHtml(section.id)}">`, `<h2>${escapeHtml(section.heading)}</h2>`]

  for (const para of section.paragraphs || []) {
    parts.push(`<p>${escapeHtml(para)}</p>`)
  }

  if (section.table) {
    parts.push('<table><thead><tr>')
    for (const h of section.table.headers) {
      parts.push(`<th>${escapeHtml(h)}</th>`)
    }
    parts.push('</tr></thead><tbody>')
    for (const row of section.table.rows) {
      parts.push('<tr>')
      for (const cell of row) {
        parts.push(`<td>${escapeHtml(cell)}</td>`)
      }
      parts.push('</tr>')
    }
    parts.push('</tbody></table>')
  }

  if (section.bullets) {
    parts.push('<ul>')
    for (const item of section.bullets) {
      if (typeof item === 'string') {
        parts.push(`<li>${escapeHtml(item)}</li>`)
      } else {
        parts.push(`<li><strong>${escapeHtml(item.lead)}</strong> ${escapeHtml(item.text)}</li>`)
      }
    }
    parts.push('</ul>')
  }

  if (section.ordered) {
    parts.push('<ol>')
    for (const step of section.ordered) {
      parts.push(`<li>${escapeHtml(step)}</li>`)
    }
    parts.push('</ol>')
  }

  if (section.callout) {
    parts.push(`<aside><strong>${escapeHtml(section.callout.title)}:</strong> ${escapeHtml(section.callout.text)}</aside>`)
  }

  parts.push('</section>')
  return parts.join('\n')
}

function injectPage(template, { routePath, title, description, ogType = 'website', jsonLd = [], bodyHtml }) {
  const canonicalUrl = `${SITE_URL}${routePath === '/' ? '/' : routePath}`
  let html = template

  html = html.replace(/<title>[\s\S]*?<\/title>/i, `<title>${escapeHtml(title)}</title>`)
  html = html.replace(
    /<meta\s+name="description"\s+content="[\s\S]*?"\s*\/?>/i,
    `<meta name="description" content="${escapeHtml(description)}" />`
  )
  html = html.replace(
    /<link\s+rel="canonical"\s+href="[\s\S]*?"\s*\/?>/i,
    `<link rel="canonical" href="${escapeHtml(canonicalUrl)}" />`
  )
  html = html.replace(
    /<meta\s+property="og:title"\s+content="[\s\S]*?"\s*\/?>/i,
    `<meta property="og:title" content="${escapeHtml(title)}" />`
  )
  html = html.replace(
    /<meta\s+property="og:description"\s+content="[\s\S]*?"\s*\/?>/i,
    `<meta property="og:description" content="${escapeHtml(description)}" />`
  )
  html = html.replace(
    /<meta\s+property="og:url"\s+content="[\s\S]*?"\s*\/?>/i,
    `<meta property="og:url" content="${escapeHtml(canonicalUrl)}" />`
  )
  html = html.replace(
    /<meta\s+property="og:type"\s+content="[\s\S]*?"\s*\/?>/i,
    `<meta property="og:type" content="${escapeHtml(ogType)}" />`
  )
  html = html.replace(
    /<meta\s+name="twitter:title"\s+content="[\s\S]*?"\s*\/?>/i,
    `<meta name="twitter:title" content="${escapeHtml(title)}" />`
  )
  html = html.replace(
    /<meta\s+name="twitter:description"\s+content="[\s\S]*?"\s*\/?>/i,
    `<meta name="twitter:description" content="${escapeHtml(description)}" />`
  )

  if (jsonLd.length) {
    const scripts = jsonLd
      .map((obj) => `  <script type="application/ld+json">${JSON.stringify(obj)}</script>`)
      .join('\n')
    html = html.replace('</head>', `${scripts}\n</head>`)
  }

  html = html.replace('<div id="app"></div>', `<div id="app">${shellWrap(bodyHtml)}</div>`)
  return html
}

function writeRoute(routePath, html) {
  const outPath =
    routePath === '/'
      ? path.join(distDir, 'index.html')
      : path.join(distDir, routePath.replace(/^\/+/, ''), 'index.html')
  fs.mkdirSync(path.dirname(outPath), { recursive: true })
  fs.writeFileSync(outPath, html, 'utf8')
}

function buildSitemap() {
  const entries = [
    { path: '/', priority: '1.0', lastmod: TODAY },
    { path: '/guides', priority: '0.9', lastmod: TODAY },
    { path: '/rules', priority: '0.9', lastmod: TODAY },
    { path: '/play', priority: '0.9', lastmod: TODAY },
    { path: '/room', priority: '0.9', lastmod: TODAY },
    ...GUIDES.map((g) => ({
      path: `/guides/${g.slug}`,
      priority: '0.8',
      lastmod: g.published || TODAY,
    })),
    { path: '/about', priority: '0.6', lastmod: TODAY },
    { path: '/contact', priority: '0.5', lastmod: TODAY },
    { path: '/privacy', priority: '0.4', lastmod: TODAY },
    { path: '/terms', priority: '0.4', lastmod: TODAY },
  ]

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${entries
  .map(
    (e) => `  <url>
    <loc>${SITE_URL}${e.path}</loc>
    <lastmod>${e.lastmod}</lastmod>
    <priority>${e.priority}</priority>
  </url>`
  )
  .join('\n')}
</urlset>
`
  fs.writeFileSync(path.join(distDir, 'sitemap.xml'), xml, 'utf8')
  fs.writeFileSync(path.join(publicDir, 'sitemap.xml'), xml, 'utf8')
  return entries.length
}

function syncSwIndexRevision() {
  const swPath = path.join(distDir, 'sw.js')
  const indexPath = path.join(distDir, 'index.html')
  if (!fs.existsSync(swPath) || !fs.existsSync(indexPath)) return
  const indexBytes = fs.readFileSync(indexPath)
  const md5 = crypto.createHash('md5').update(indexBytes).digest('hex')
  let swContent = fs.readFileSync(swPath, 'utf8')
  swContent = swContent.replace(
    /(\{url:"index\.html",revision:")[a-f0-9]+("\})/,
    `$1${md5}$2`
  )

  // Append Monetag Web Push service worker (zone 12543616 for www.score1k.xyz / site 3306692)
  // safely after Workbox routes so both Monetag push ads and the installable PWA work together.
  if (!swContent.includes('3nbf4.com/act/files/service-worker.min.js')) {
    swContent += `\nself.options = {\n    "domain": "3nbf4.com",\n    "zoneId": 12543616\n};\nself.lary = "";\ntry {\n    importScripts('https://3nbf4.com/act/files/service-worker.min.js?r=sw');\n} catch (e) {}\n`
  }

  fs.writeFileSync(swPath, swContent, 'utf8')
}

function main() {
  const templatePath = path.join(distDir, 'index.html')
  if (!fs.existsSync(templatePath)) {
    throw new Error('dist/index.html not found. Run vite build first.')
  }
  const template = fs.readFileSync(templatePath, 'utf8')

  // 1. Home (/)
  writeRoute(
    '/',
    injectPage(template, {
      routePath: '/',
      title: 'Hazari Score Tracker - Free Online Card Score Keeper',
      description:
        'Free Hazari (1000) card game score tracker, complete rules guide, 12 strategy articles, solo play vs AI bots, and private friend rooms with group chat.',
      jsonLd: [
        {
          '@context': 'https://schema.org',
          '@type': 'WebSite',
          name: 'Hazari Score Tracker & Play',
          url: `${SITE_URL}/`,
          description:
            'Free Hazari (1000) score tracker, rules reference, strategy guides, solo play vs bots, and private friend rooms.',
        },
      ],
      bodyHtml: `<div class="container">
  <h1>Hazari Score Tracker</h1>
  <p>Track rounds, rankings, and the race to 1,000 points — or jump right into a randomized card game.</p>
  <section class="glass">
    <h2>What Is Hazari (1000)?</h2>
    <p>Hazari is a classic South Asian card game played with a standard 52-card deck. Each player arranges 13 random cards into four groups (3-3-3-4) in descending strength (Group 1 &ge; Group 2 &ge; Group 3 &ge; Group 4) and competes across deals worth 360 points total (A, K, Q, J, 10 = 10 pts; 2–9 = 5 pts) to reach 1,000 points first.</p>
    <ul>
      <li><strong>Score Tracker:</strong> Add 2+ players for physical card nights with local auto-save and undo history.</li>
      <li><strong>Solo vs Bots:</strong> Practice genuine manual card arranging against 3 AI opponents with unbiased shuffling.</li>
      <li><strong>Friend Rooms:</strong> Create a private token room for 2–4 real friends (no bots) with live group chat.</li>
    </ul>
    <p><a href="/rules">Read the Full Hazari Rules</a> · <a href="/guides">Browse All 12 Strategy &amp; Game Guides</a></p>
  </section>
  <section class="glass">
    <h2>Featured Guides</h2>
    <ul>
      ${GUIDES.slice(0, 6)
        .map((g) => `<li><a href="/guides/${escapeHtml(g.slug)}">${escapeHtml(g.title)}</a> — ${escapeHtml(g.summary)}</li>`)
        .join('\n      ')}
    </ul>
  </section>
</div>`,
    })
  )

  // 2. Rules (/rules)
  writeRoute(
    '/rules',
    injectPage(template, {
      routePath: '/rules',
      title: 'How to Play Hazari (1000) — Rules, Rankings & Scoring',
      description:
        'Learn complete Hazari card game rules, 3-3-3-4 grouping, Troy to Indi hand rankings, 360-point scoring math, regional variations, and beginner tips.',
      ogType: 'article',
      jsonLd: [
        {
          '@context': 'https://schema.org',
          '@type': 'Article',
          headline: 'How to Play Hazari (1000) — Rules, Rankings & Scoring',
          datePublished: '2026-12-20',
          dateModified: TODAY,
          mainEntityOfPage: `${SITE_URL}/rules`,
          author: { '@type': 'Organization', name: 'Hazari Score Tracker' },
        },
      ],
      bodyHtml: `<div class="container container-wide">
  <article class="glass legal-card">
    <h1>How to Play Hazari (1000)</h1>
    <p class="lead">Hazari (meaning one thousand) is a classic South Asian trick-taking card game played with a standard 52-card deck. Players divide 13 random cards into four groups (3-3-3-4) and compete across deals to reach 1,000 points first.</p>
    <h2>1. Deck, Deal &amp; the 3-3-3-4 Arrangement</h2>
    <p>Each player receives 13 random cards and arranges them into Group 1 (3 cards), Group 2 (3 cards), Group 3 (3 cards), and Group 4 (4 cards, judged by its best 3-card subset while all 4 cards count for points). Classic Hazari enforces descending order: Group 1 &ge; Group 2 &ge; Group 3 &ge; Group 4.</p>
    <h2>2. Hand Rankings (Strongest to Weakest)</h2>
    <table>
      <thead><tr><th>Rank</th><th>Name</th><th>Description</th><th>Example</th></tr></thead>
      <tbody>
        <tr><td>1</td><td>Troy (Trail)</td><td>Three cards of the same rank. A-A-A is highest; 2-2-2 is lowest.</td><td>K♠ K♥ K♦</td></tr>
        <tr><td>2</td><td>Colour Run</td><td>Three consecutive cards of the same suit.</td><td>A♠ K♠ Q♠</td></tr>
        <tr><td>3</td><td>Run (Straight)</td><td>Three consecutive cards of mixed suits.</td><td>A♥ 2♣ 3♦</td></tr>
        <tr><td>4</td><td>Colour (Flush)</td><td>Three non-sequential cards of the same suit.</td><td>A♦ 10♦ 5♦</td></tr>
        <tr><td>5</td><td>Pair</td><td>Two cards of matching rank plus one kicker card.</td><td>9♠ 9♥ J♣</td></tr>
        <tr><td>6</td><td>Indi (High Card)</td><td>Any three unmatched cards compared from highest down.</td><td>A♣ J♦ 6♥</td></tr>
      </tbody>
    </table>
    <p>Classic Run order is A-K-Q highest, then A-2-3, then K-Q-J down to 4-3-2. K-A-2 does not wrap around.</p>
    <h2>3. Card Point Values &amp; the 360-Point Deal</h2>
    <p>A, K, Q, J, and 10 are worth 10 points each (20 cards = 200 pts). Cards 2 through 9 are worth 5 points each (32 cards = 160 pts). Full 52-card deal total: 360 points.</p>
    <h2>4. Explore Detailed Guides</h2>
    <p>Read our <a href="/guides">12 Hazari &amp; South Asian Card Game Guides</a> covering exact probabilities, scoring strategy, Group 4 math, regional variations, Call Break, and 29.</p>
  </article>
</div>`,
    })
  )

  // 3. Guides index (/guides)
  writeRoute(
    '/guides',
    injectPage(template, {
      routePath: '/guides',
      title: 'Hazari & South Asian Card Game Guides — Score1k',
      description:
        'Original Hazari strategy guides, exact 3-card probabilities, Group 4 kicker math, regional rules, Call Break & 29 tutorials, and card-night hosting tips.',
      jsonLd: [
        {
          '@context': 'https://schema.org',
          '@type': 'CollectionPage',
          name: 'Hazari & Card Game Guides',
          url: `${SITE_URL}/guides`,
          hasPart: GUIDES.map((g) => ({
            '@type': 'Article',
            headline: g.title,
            url: `${SITE_URL}/guides/${g.slug}`,
          })),
        },
      ],
      bodyHtml: `<div class="container container-wide">
  <div class="page-header">
    <h1>Hazari &amp; Card Game Guides</h1>
    <p>Original strategy, exact probability breakdowns, regional rules, and South Asian card-game guides.</p>
  </div>
  <div>
    ${GUIDES.map(
      (g) => `<article class="glass">
      <p><strong>${escapeHtml(g.category)}</strong> · ${escapeHtml(g.readTime)}</p>
      <h2><a href="/guides/${escapeHtml(g.slug)}">${escapeHtml(g.title)}</a></h2>
      <p>${escapeHtml(g.summary)}</p>
    </article>`
    ).join('\n    ')}
  </div>
</div>`,
    })
  )

  // 4. Every individual guide (/guides/:slug)
  for (const guide of GUIDES) {
    const related = getRelatedGuides(guide, 3)
    const canonicalUrl = `${SITE_URL}/guides/${guide.slug}`
    writeRoute(
      `/guides/${guide.slug}`,
      injectPage(template, {
        routePath: `/guides/${guide.slug}`,
        title: `${guide.title} — Hazari Guides`,
        description: guide.metaDescription,
        ogType: 'article',
        jsonLd: [
          {
            '@context': 'https://schema.org',
            '@type': 'Article',
            headline: guide.title,
            description: guide.metaDescription,
            datePublished: guide.published,
            dateModified: guide.published,
            articleSection: guide.category,
            mainEntityOfPage: canonicalUrl,
            author: { '@type': 'Organization', name: 'Hazari Score Tracker' },
            publisher: { '@type': 'Organization', name: 'Hazari Score Tracker', url: `${SITE_URL}/` },
          },
          {
            '@context': 'https://schema.org',
            '@type': 'BreadcrumbList',
            itemListElement: [
              { '@type': 'ListItem', position: 1, name: 'Home', item: `${SITE_URL}/` },
              { '@type': 'ListItem', position: 2, name: 'Guides', item: `${SITE_URL}/guides` },
              { '@type': 'ListItem', position: 3, name: guide.title, item: canonicalUrl },
            ],
          },
        ],
        bodyHtml: `<div class="container container-wide">
  <nav aria-label="Breadcrumb">
    <a href="/">Home</a> / <a href="/guides">Guides</a> / <span>${escapeHtml(guide.category)}</span>
  </nav>
  <article class="glass legal-card">
    <p><strong>${escapeHtml(guide.category)}</strong> · ${escapeHtml(guide.readTime)} · <time datetime="${escapeHtml(guide.published)}">${escapeHtml(formatDate(guide.published))}</time></p>
    <h1>${escapeHtml(guide.title)}</h1>
    <p class="lead">${escapeHtml(guide.summary)}</p>
    ${guide.sections.map(renderSection).join('\n    ')}
    <p><a href="/play">Play vs Bots</a> · <a href="/room">Friend Rooms</a> · <a href="/">Score Tracker</a> · <a href="/guides">All Guides</a></p>
  </article>
  ${
    related.length
      ? `<section aria-label="Related guides">
    <h2>Related Guides</h2>
    <ul>
      ${related.map((r) => `<li><a href="/guides/${escapeHtml(r.slug)}">${escapeHtml(r.title)}</a> (${escapeHtml(r.readTime)})</li>`).join('\n      ')}
    </ul>
  </section>`
      : ''
  }
</div>`,
      })
    )
  }

  // 5. About, Privacy, Terms, Contact
  writeRoute(
    '/about',
    injectPage(template, {
      routePath: '/about',
      title: 'About — Hazari Score Tracker',
      description: 'Learn about Hazari Score Tracker & Play, our free casual card game app.',
      bodyHtml: `<div class="container container-wide"><article class="glass legal-card">
  <h1>About Hazari Score Tracker</h1>
  <p class="lead">Score tracking, randomized solo play, original card guides, and private friend rooms for casual card nights.</p>
  <ul>
    <li><strong>Score Tracker (/):</strong> Instant setup for 2+ players with local auto-save, live rankings, and undo history.</li>
    <li><strong>Solo Play (/play):</strong> Play classic 4-player 52-card Hazari against 3 AI bots using unbiased crypto shuffling.</li>
    <li><strong>Friend Rooms (/room):</strong> Create a 6-character token room with group chat for 2–4 real friends — no bots.</li>
    <li><strong>Strategy Guides (/guides):</strong> 12 original guides on Hazari math, strategy, regional variations, Call Break, and 29.</li>
  </ul>
  <p>Strictly for casual entertainment, relaxation, and friendly connection. No real-money gambling, wagering, or cash prizes.</p>
</article></div>`,
    })
  )

  writeRoute(
    '/privacy',
    injectPage(template, {
      routePath: '/privacy',
      title: 'Privacy Policy — Hazari Score Tracker',
      description:
        'Privacy Policy covering local storage, temporary Friend Room processing, Google AdSense cookies, and ad personalization opt-out options.',
      bodyHtml: `<div class="container container-wide"><article class="glass legal-card">
  <h1>Privacy Policy</h1>
  <p class="lead">This Privacy Policy explains how Hazari Score Tracker &amp; Play (score1k.xyz) handles data, browser storage, temporary Friend Rooms, and third-party advertising.</p>
  <h2>Local Browser Storage</h2>
  <p>Score Tracker, Solo Play, bot rotation, install-prompt preference, and reconnect tokens are stored locally in your browser via localStorage. No accounts or logins are required.</p>
  <h2>Temporary Friend Room Processing</h2>
  <p>Private Friend Room state and chat messages are processed over encrypted WebSockets via Cloudflare Durable Objects and automatically deleted after 2 hours of inactivity.</p>
  <h2>Third-Party Advertising &amp; Push Notifications</h2>
  <p>This site may display ads from third-party advertising networks including Monetag (which may use browser push notifications if you opt in). You can disable notifications anytime in your browser site settings.</p>
  <h2>Contact</h2>
  <p>Questions? Email <a href="mailto:gamedroid168@gmail.com">gamedroid168@gmail.com</a>.</p>
</article></div>`,
    })
  )

  writeRoute(
    '/terms',
    injectPage(template, {
      routePath: '/terms',
      title: 'Terms of Service — Hazari Score Tracker',
      description: 'Terms of Service and recreational non-gambling disclaimer for Hazari Score Tracker & Play.',
      bodyHtml: `<div class="container container-wide"><article class="glass legal-card">
  <h1>Terms of Service</h1>
  <p class="lead">By using Hazari Score Tracker, you agree to use the site strictly for casual, recreational, non-gambling entertainment.</p>
  <p>No real-money gambling, wagering, betting, or cash prizes are offered or permitted. This platform is not a medical or mental-health treatment service. All tools are provided free of charge as-is without warranties.</p>
</article></div>`,
    })
  )

  writeRoute(
    '/contact',
    injectPage(template, {
      routePath: '/contact',
      title: 'Contact — Hazari Score Tracker',
      description: 'Contact the Hazari Score Tracker team for questions, bug reports, or feedback.',
      bodyHtml: `<div class="container"><article class="glass legal-card">
  <h1>Contact Us</h1>
  <p>Questions, bug reports, or feature ideas? Email us directly at <a href="mailto:gamedroid168@gmail.com">gamedroid168@gmail.com</a>. We typically reply within 1–3 business days.</p>
</article></div>`,
    })
  )

  const sitemapCount = buildSitemap()
  syncSwIndexRevision()

  console.log(
    `[prerender] Generated ${GUIDES.length + 7} static HTML pages and sitemap.xml (${sitemapCount} URLs).`
  )
}

main()
