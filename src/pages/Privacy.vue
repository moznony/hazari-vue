<template>
  <div class="container container-wide">
    <div class="glass legal-card">
      <h1>Privacy Policy</h1>
      <p class="lead">
        This Privacy Policy explains how <strong>Hazari Score Tracker &amp; Play</strong>
        (<code>score1k.xyz</code>) handles data, browser storage, temporary Friend Rooms, and
        third-party advertising such as Google AdSense.
      </p>

      <h2>1. Information We Do Not Collect</h2>
      <p>
        We do not require user accounts, logins, phone numbers, real names, or payment details.
        We do not sell personal information or maintain a permanent database of player profiles.
      </p>

      <h2>2. Local Browser Storage</h2>
      <p>
        The Score Tracker, Solo Play mode, recent bot rotation, install-prompt preference, and
        your per-room reconnect token are stored locally in your browser via
        <code>localStorage</code> so your match survives refreshes. You can erase this anytime
        using the New Game / Exit Match controls or by clearing your browser site data.
      </p>

      <h2>3. Temporary Friend Room Processing</h2>
      <p>
        When you create or join a private Friend Room (<code>/room</code>), the display name you
        enter, your chat messages, and active card-room state are processed in real time through
        <strong>Cloudflare Durable Objects</strong> over encrypted WebSockets (<code>wss://</code>)
        so all friends in the room stay synchronized. Rooms are automatically deleted by a server
        cleanup alarm after <strong>2 hours of inactivity</strong> once players disconnect.
      </p>

      <h2>4. Third-Party Advertising, Ezoic &amp; Cookies</h2>
      <p>
        This site partners with <strong>Ezoic</strong> and third-party advertising providers
        (including Google) to serve ads and support free access:
      </p>
      <ul>
        <li>
          Third-party vendors, <strong>including Google</strong>, use cookies and similar
          technologies to serve ads based on your prior visits to this website or other websites
          on the Internet.
        </li>
        <li>
          Google's use of advertising cookies enables it and its partners to serve ads to users
          based on their visits to this site and/or other sites online.
        </li>
        <li>
          You may opt out of personalized advertising by visiting
          <a href="https://myadcenter.google.com/" target="_blank" rel="noopener noreferrer">Google Ads Settings (My Ad Center)</a>.
          You can also opt out of some third-party vendors' uses of cookies for personalized
          advertising at
          <a href="https://www.aboutads.info/choices/" target="_blank" rel="noopener noreferrer">aboutads.info</a>.
        </li>
      </ul>
      <p>
        If you access this site from the European Economic Area (EEA), the UK, or Switzerland,
        consent choices for advertising cookies are presented via our Consent Management Platform
        (CMP) before personalized ads are shown.
      </p>
      <div class="ezoic-privacy-box">
        <span id="ezoic-privacy-policy-embed"></span>
      </div>

      <h2>5. Contact Form &amp; Direct Inquiries</h2>
      <p>
        If you reach out via our <router-link to="/contact">Contact page</router-link> or send an
        email directly, we use your email address solely to respond to your inquiry or bug report.
      </p>

      <h2>6. Children's Privacy</h2>
      <p>
        This website is designed for general casual entertainment and does not knowingly collect
        personal information from children under 13. If you believe a child has submitted personal
        information via email, please contact us so we can delete it.
      </p>

      <h2>7. Security &amp; Policy Updates</h2>
      <p>
        All connections to <code>score1k.xyz</code> and our room WebSocket server use HTTPS /
        WSS encryption. We may update this Privacy Policy from time to time; changes take effect
        when posted on this page.
      </p>

      <h2>8. Contact Us</h2>
      <p>
        Questions about this Privacy Policy? Email us at
        <a href="mailto:gamedroid168@gmail.com">gamedroid168@gmail.com</a> or visit our
        <router-link to="/contact">Contact page</router-link>.
      </p>

      <p class="meta-date">
        Last updated: December 20, 2026 ·
        <router-link to="/terms">Terms of Service</router-link>
      </p>
    </div>
  </div>
</template>

<style scoped>
.legal-card a {
  color: #4ade80;
  text-decoration: none;
}

.legal-card a:hover {
  text-decoration: underline;
}

.legal-card code {
  color: #86efac;
  background: rgba(34, 197, 94, 0.12);
  padding: 1px 5px;
  border-radius: 4px;
  font-size: 12.5px;
}

.ezoic-privacy-box {
  margin-top: 12px;
  font-size: 13px;
  color: #cbd5e1;
}
</style>
