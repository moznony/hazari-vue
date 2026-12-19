<template>
  <div class="container container-wide">
    <div class="page-header">
      <h1>About Hazari Score Tracker</h1>
      <p>A fast, distraction-free scorekeeper built for card nights.</p>
    </div>

    <div class="glass legal-card">
      <p class="lead">
        Hazari Score Tracker helps players focus on the cards instead of mental math or scrap paper.
        Open the app, add your players, and start counting toward 1,000 points immediately.
      </p>

      <h2>What It Includes</h2>
      <ul>
        <li>Instant setup with two or more players and no account required.</li>
        <li>Automatic local saving so refreshing the page does not erase your match.</li>
        <li>Live leaderboard rankings with visual progress toward 1,000 points.</li>
        <li>Per-player entry history with timestamps and quick undo support.</li>
      </ul>

      <h2>Private by Design</h2>
      <p>
        Player names and scores stay in your browser's local storage on your own device.
        Nothing is uploaded to a server.
      </p>

      <div class="cta-row">
        <router-link to="/" class="cta-link">Start a Game</router-link>
        <router-link to="/contact" class="cta-secondary">Send Feedback</router-link>
      </div>
    </div>
  </div>
</template>

<style scoped>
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
  transition: transform 0.15s ease, opacity 0.2s ease, background-color 0.2s ease;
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
