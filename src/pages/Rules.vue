<template>
  <div class="container container-wide rules-page">
    <div class="page-header">
      <h1>How to Play Hazari (1000)</h1>
      <p>Complete guide to rules, hand rankings, point values, regional variations, and strategy.</p>
    </div>

    <article class="glass legal-card">
      <p class="lead">
        <strong>Hazari</strong> (from the word meaning <em>one thousand</em>) is a classic South
        Asian trick-taking card game played across Bangladesh, Assam, West Bengal, and neighboring
        regions. Using a standard 52-card deck with no jokers, players divide their cards into
        four groups and compete across deals to reach <strong>1,000 points</strong> first.
      </p>

      <EzoicAd :id="111" />

      <h2>1. Deck, Deal &amp; the 3-3-3-4 Arrangement</h2>
      <p>
        In a traditional 4-player game, all 52 cards are dealt so each player receives
        <strong>13 random cards</strong>. Players privately arrange those 13 cards into four
        distinct groups:
      </p>
      <ul>
        <li><strong>Group 1:</strong> 3 cards</li>
        <li><strong>Group 2:</strong> 3 cards</li>
        <li><strong>Group 3:</strong> 3 cards</li>
        <li><strong>Group 4:</strong> 4 cards (the strongest 3-card combination decides Trick 4, while all 4 cards count toward points)</li>
      </ul>
      <p>
        For <strong>2-player or 3-player custom rooms</strong> on this site, each player still
        receives 13 random cards (26 or 39 cards in play) and any remaining cards stay undealt so
        the exact 3-3-3-4 format works cleanly with no bots needed.
      </p>

      <h2>2. Hand Rankings (Strongest to Weakest)</h2>
      <div class="table-wrap">
        <table class="rules-table">
          <thead>
            <tr>
              <th>Rank</th>
              <th>Name</th>
              <th>Description</th>
              <th>Example</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td><span class="tier-badge">1</span></td>
              <td><strong>Troy</strong> (Trail)</td>
              <td>Three cards of the same rank. A-A-A is highest; 2-2-2 is lowest.</td>
              <td>K♠ K♥ K♦</td>
            </tr>
            <tr>
              <td><span class="tier-badge">2</span></td>
              <td><strong>Colour Run</strong></td>
              <td>Three consecutive cards of the same suit.</td>
              <td>A♠ K♠ Q♠</td>
            </tr>
            <tr>
              <td><span class="tier-badge">3</span></td>
              <td><strong>Run</strong> (Straight)</td>
              <td>Three consecutive cards of mixed suits.</td>
              <td>A♥ 2♣ 3♦</td>
            </tr>
            <tr>
              <td><span class="tier-badge">4</span></td>
              <td><strong>Colour</strong> (Flush)</td>
              <td>Three non-sequential cards of the same suit (highest card breaks ties).</td>
              <td>A♦ 10♦ 5♦</td>
            </tr>
            <tr>
              <td><span class="tier-badge">5</span></td>
              <td><strong>Pair</strong></td>
              <td>Two cards of matching rank plus one kicker card.</td>
              <td>9♠ 9♥ J♣</td>
            </tr>
            <tr>
              <td><span class="tier-badge">6</span></td>
              <td><strong>Indi</strong> (High Card)</td>
              <td>Any three unmatched cards; compared from highest card down.</td>
              <td>A♣ J♦ 6♥</td>
            </tr>
          </tbody>
        </table>
      </div>
      <p class="rules-note">
        <strong>Run Order:</strong> Classic Hazari ranks <code>A-K-Q</code> highest, followed by
        <code>A-2-3</code>, then <code>K-Q-J</code> down to <code>4-3-2</code>. Sequences do not
        wrap around past Ace (so <code>K-A-2</code> counts as Indi, not a Run). Suits themselves
        carry no hierarchy.
      </p>

      <h2>3. Card Point Values &amp; the 360-Point Deal</h2>
      <div class="table-wrap">
        <table class="rules-table">
          <thead>
            <tr>
              <th>Cards</th>
              <th>Points Each</th>
              <th>Count in Deck</th>
              <th>Subtotal</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td><strong>A, K, Q, J, 10</strong></td>
              <td>10 pts</td>
              <td>20 cards</td>
              <td>200 pts</td>
            </tr>
            <tr>
              <td><strong>9, 8, 7, 6, 5, 4, 3, 2</strong></td>
              <td>5 pts</td>
              <td>32 cards</td>
              <td>160 pts</td>
            </tr>
            <tr class="total-row">
              <td><strong>Full 52-Card Deal</strong></td>
              <td>—</td>
              <td><strong>52 cards</strong></td>
              <td><strong>360 pts</strong></td>
            </tr>
          </tbody>
        </table>
      </div>
      <p>
        At the end of every trick, the winning player captures every card revealed in that group
        and adds the total face value of those cards to their score.
      </p>

      <h2>4. How Each Deal Plays Out</h2>
      <ol class="steps-list">
        <li>Every player receives 13 unsorted random cards and locks in their four groups privately.</li>
        <li><strong>Group 1</strong> reveals one player at a time in circular turn order. The strongest hand wins all points in Trick 1.</li>
        <li>The winner of the previous group leads the next group reveal (Groups 2, 3, and 4).</li>
        <li>After all four groups resolve, scores update. Play continues across deals until a player reaches the winning target (usually <strong>1,000 points</strong>).</li>
        <li>If multiple players tie for the highest score past the target at the end of a deal, a <strong>Sudden Death</strong> deal breaks the tie.</li>
      </ol>

      <h2>5. Regional &amp; House-Rule Variations</h2>
      <p>
        Because Hazari is a social game passed down across families and towns, rules vary slightly
        between regions:
      </p>
      <ul>
        <li><strong>Group ordering:</strong> Classic Hazari requires arranging groups from strongest to weakest (<strong>Group 1 ≥ Group 2 ≥ Group 3 ≥ Group 4</strong>), so your strongest combination is always played first.</li>
        <li><strong>Identical hand ties:</strong> Some tables award the trick to the player who revealed later; others split trick points evenly between tied winners (which keeps deal totals exact).</li>
        <li><strong>Winning target:</strong> Quick games often stop at <strong>500 pts</strong>, classic matches at <strong>1,000 pts</strong>, and longer sessions at <strong>1,500 pts</strong>.</li>
      </ul>

      <h2>6. Beginner Tips (Without Spoilers)</h2>
      <ul>
        <li><strong>Count point density:</strong> Winning a group loaded with 10s, Jacks, Queens, Kings, and Aces matters far more than winning a trick full of 2–6s.</li>
        <li><strong>Use Group 4 wisely:</strong> Group 4 holds 4 cards, so even a spare high card can turn an ordinary group into a higher-scoring trick.</li>
        <li><strong>Balance your middle groups:</strong> Going all-in on Group 1 sometimes leaves Groups 2 and 3 too weak to capture the remaining points.</li>
      </ul>

      <h2>Frequently Asked Questions</h2>
      <div class="faq-list">
        <div class="faq-item">
          <h3>Is this real-money gambling?</h3>
          <p>No. Hazari Score Tracker &amp; Play is strictly for casual entertainment, learning, and friendly connection. No money, wagering, betting, or cash prizes are ever involved.</p>
        </div>
        <div class="faq-item">
          <h3>Do I need an account or download?</h3>
          <p>No login is required. You can play right in your browser or install it as a fullscreen app on Android or iPhone for smoother card sorting and automatic updates.</p>
        </div>
        <div class="faq-item">
          <h3>Are the dealt cards really random?</h3>
          <p>Yes. Both Solo Play and Friend Rooms shuffle with a Fisher-Yates algorithm backed by <code>crypto.getRandomValues()</code> and deal cards completely unsorted.</p>
        </div>
      </div>

      <div class="cta-row">
        <router-link to="/guides" class="cta-link">Browse 12 Strategy Guides</router-link>
        <router-link to="/play" class="cta-secondary">Practice vs Bots</router-link>
        <router-link to="/room" class="cta-secondary">Play With Friends</router-link>
        <router-link to="/" class="cta-secondary">Score Tracker</router-link>
      </div>
    </article>

    <EzoicAd :id="105" />
  </div>
</template>

<script setup>
import EzoicAd from '../components/EzoicAd.vue'
</script>

<style scoped>
.table-wrap {
  overflow-x: auto;
  margin: 12px 0 16px;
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
  font-size: 12px;
  text-transform: uppercase;
  letter-spacing: 0.04em;
  color: var(--text-muted);
  background: rgba(255, 255, 255, 0.03);
}

.total-row td {
  border-top: 1px solid rgba(34, 197, 94, 0.35);
  border-bottom: none;
  color: #bbf7d0;
  background: var(--accent-soft);
}

.tier-badge {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 24px;
  height: 24px;
  border-radius: 999px;
  background: var(--accent-soft);
  border: 1px solid rgba(34, 197, 94, 0.3);
  color: #4ade80;
  font-size: 12px;
  font-weight: 700;
}

.rules-note {
  padding: 11px 14px;
  border-radius: var(--radius-sm);
  background: rgba(59, 130, 246, 0.08);
  border: 1px solid rgba(59, 130, 246, 0.25);
  color: #cbd5e1 !important;
  font-size: 13px !important;
  margin-top: 4px;
}

.rules-note code {
  color: #93c5fd;
  background: rgba(59, 130, 246, 0.14);
  padding: 1px 5px;
  border-radius: 4px;
  font-size: 12px;
}

.steps-list {
  padding-left: 20px;
  margin: 10px 0;
}

.steps-list li {
  margin: 8px 0;
}

.faq-list {
  display: flex;
  flex-direction: column;
  gap: 12px;
  margin-top: 10px;
}

.faq-item {
  padding: 14px 16px;
  border-radius: var(--radius-md);
  background: rgba(255, 255, 255, 0.03);
  border: 1px solid var(--border);
}

.faq-item h3 {
  font-size: 14.5px;
  margin-bottom: 4px;
  color: var(--text);
}

.faq-item p {
  font-size: 13.5px;
  margin: 0;
}

.cta-row {
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
  margin-top: 24px;
}

.cta-link,
.cta-secondary {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  padding: 10px 18px;
  border-radius: var(--radius-md);
  font-size: 14px;
  font-weight: 600;
  text-decoration: none;
  transition: transform 0.15s ease, opacity 0.2s ease;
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
</style>
