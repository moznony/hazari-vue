export const GUIDE_CATEGORIES = [
  'All',
  'Math & Odds',
  'Strategy',
  'Rules',
  'Variations',
  'Related Games',
  'Hosting',
]

export const GUIDES = [
  {
    slug: 'hazari-hand-rankings-odds',
    title: 'Hazari Hand Rankings & Exact 3-Card Probabilities',
    metaDescription:
      'Every Hazari 3-card hand ranking from Troy to Indi with exact combinatorics out of 22,100 combinations, plus why Colour Run is rarer than Troy.',
    category: 'Math & Odds',
    readTime: '6 min read',
    published: '2026-12-22',
    summary:
      'A complete mathematical breakdown of all 22,100 possible 3-card Hazari hands, why the rarest hand only ranks second, and what happens across a full 13-card deal.',
    relatedSlugs: [
      'a-2-3-run-ranking-explained',
      'group-4-kicker-strategy',
      'hazari-scoring-strategy',
    ],
    sections: [
      {
        id: 'sample-space',
        heading: 'All 22,100 Possible 3-Card Hands',
        paragraphs: [
          'A standard 52-card deck without jokers creates exactly C(52, 3) = 22,100 unique 3-card combinations. When you split a 13-card Hazari hand into groups, every 3-card group (and every 3-card subset inside Group 4) falls into one of six mutually exclusive tiers.',
          'Knowing these exact numbers helps you judge whether a particular group is genuinely strong or merely average at a four-player table.',
        ],
        table: {
          headers: ['Tier', 'Hand Name', 'Exact Combos', 'Probability', 'Approx. Odds'],
          rows: [
            ['1', 'Troy (Three of a Kind)', '52', '0.235%', '1 in 425'],
            ['2', 'Colour Run (Straight Flush)', '48', '0.217%', '1 in 460'],
            ['3', 'Run (Straight, mixed suits)', '720', '3.258%', '1 in 31'],
            ['4', 'Colour (Flush, non-straight)', '1,096', '4.959%', '1 in 20'],
            ['5', 'Pair (Two of a rank + kicker)', '3,744', '16.941%', '1 in 5.9'],
            ['6', 'Indi (High Card)', '16,440', '74.389%', '3 in 4'],
          ],
        },
        callout: {
          tone: 'info',
          title: 'Total Check',
          text: '52 + 48 + 720 + 1,096 + 3,744 + 16,440 = 22,100. Every single 3-card group in Hazari is accounted for once and only once.',
        },
      },
      {
        id: 'why-troy-beats-colour-run',
        heading: 'The Famous Quirks: Colour Run Is Rarer Than Troy',
        paragraphs: [
          'If you compare the raw counts closely, something surprising stands out: there are only 48 Colour Runs in a 52-card deck (12 valid three-card sequences multiplied by 4 suits), while there are 52 Troys (13 ranks multiplied by 4 suit combinations each).',
          'In games like Teen Patti and classic Hazari, tradition ranks Troy at the very top anyway. Historically, collecting three matching ranks felt cleaner and easier to teach around family tables than counting wrapping rules, so A-A-A became the undisputed crown jewel even though A♠ K♠ Q♠ is statistically slightly harder to draw.',
          'The practical takeaway is simple: if you hold both a low Troy (say 2-2-2) and a high Colour Run (say A-K-Q of Hearts), the 2-2-2 still beats the A-K-Q of Hearts in a showdown under standard Hazari rules.',
        ],
      },
      {
        id: 'how-each-count-works',
        heading: 'How Each Count Is Derived',
        bullets: [
          {
            lead: 'Troy (52):',
            text: 'Choose 1 of the 13 ranks, then choose 3 of its 4 suits. 13 × 4 = 52.',
          },
          {
            lead: 'Colour Run (48):',
            text: 'Choose 1 of the 12 consecutive ranks (A-2-3, 2-3-4, ..., J-Q-K, Q-K-A), then choose 1 of the 4 suits. 12 × 4 = 48. Remember K-A-2 is not a valid sequence.',
          },
          {
            lead: 'Run (720):',
            text: 'Each of the 12 sequences has 4 × 4 × 4 = 64 suit combinations. Subtract the 4 same-suit Colour Runs to get 60 mixed-suit Runs per sequence. 12 × 60 = 720.',
          },
          {
            lead: 'Colour (1,096):',
            text: 'From one suit of 13 cards, there are C(13, 3) = 286 combinations. Across 4 suits that gives 1,144 flushes. Subtract the 48 Colour Runs to leave 1,096 plain Colours.',
          },
          {
            lead: 'Pair (3,744):',
            text: 'Choose 1 rank for the pair (13), choose 2 of its 4 suits (6), and choose 1 kicker from the remaining 48 cards. 13 × 6 × 48 = 3,744.',
          },
          {
            lead: 'Indi (16,440):',
            text: 'Everything left over after subtracting the five made-hand tiers from 22,100.',
          },
        ],
      },
      {
        id: 'full-13-card-reality',
        heading: 'Why 13-Card Hands Feel So Much Stronger',
        paragraphs: [
          'New players often assume a Troy shows up once every few hundred deals, because a single random 3-card draw only hits Troy 0.235% of the time. That changes dramatically once you hold 13 cards at once.',
          'Exact inclusion-exclusion math shows that a random 13-card Hazari hand contains at least one rank appearing 3 or more times (a guaranteed Troy if you choose to keep it together) 49.04% of the time — nearly half of every deal you pick up. You even have a 3.42% chance (about 1 in 29 deals) of receiving all four cards of a single rank.',
          'And by the pigeonhole principle, because 13 cards are spread across only 4 suits, every single Hazari hand is mathematically guaranteed to hold at least 4 cards of at least one suit. That means you can always form a Colour (or better) if you want one — the real puzzle is deciding whether breaking up a Colour helps your overall four-group structure.',
        ],
      },
      {
        id: 'practical-table-reading',
        heading: 'Using Odds While Arranging Your Hand',
        ordered: [
          'Expect strong Group 1s: in a 4-player game, roughly half the table has the raw cards for a Troy on any given deal.',
          'Respect middle Runs and Colours: a non-straight Colour beats roughly 91% of random 3-card draws, making it a steady Group 2 winner.',
          'Avoid wasting a guaranteed suit: when you have 5 cards of one suit, examine whether three of them protect Group 2 while the other two feed a Pair or high Indi.',
        ],
      },
    ],
  },
  {
    slug: 'hazari-scoring-strategy',
    title: 'Mastering the 360-Point Deal: Hazari Scoring Strategy',
    metaDescription:
      'Learn how the 360 points in a Hazari deck are distributed, why Trick 4 averages 111 points, and how to win high-value tricks instead of empty ones.',
    category: 'Strategy',
    readTime: '6 min read',
    published: '2026-12-22',
    summary:
      'Winning more tricks does not automatically win Hazari. Here is how card point density shapes every decision from Group 1 down to Group 4.',
    relatedSlugs: [
      'group-4-kicker-strategy',
      'common-hazari-mistakes',
      'hazari-hand-rankings-odds',
    ],
    sections: [
      {
        id: 'deck-economy',
        heading: 'Where All 360 Points Live',
        paragraphs: [
          'Every standard Hazari deal distributes exactly 360 points across 52 cards: 20 high cards (A, K, Q, J, 10) worth 10 points each for 200 points total, and 32 low cards (2 through 9) worth 5 points each for 160 points total.',
          'That works out to an average of 6.92 points per card, or 90 points per 13-card player hand. If you score above 90 on average per deal at a 4-player table, you are steadily climbing toward 1,000 faster than the field.',
        ],
        table: {
          headers: ['Trick (4 Players)', 'Cards Revealed', 'Minimum Value', 'Average Value', 'Maximum Value'],
          rows: [
            ['Group 1', '12 cards', '60 pts', '~83.1 pts', '120 pts'],
            ['Group 2', '12 cards', '60 pts', '~83.1 pts', '120 pts'],
            ['Group 3', '12 cards', '60 pts', '~83.1 pts', '120 pts'],
            ['Group 4', '16 cards', '80 pts', '~110.8 pts', '160 pts'],
          ],
        },
        callout: {
          tone: 'tip',
          title: 'Key Rule of Thumb',
          text: 'Group 4 accounts for nearly 31% of all points in an average deal because every player puts 4 cards on the table instead of 3.',
        },
      },
      {
        id: 'point-dumping',
        heading: 'Point Loading vs Point Dumping',
        paragraphs: [
          'Because the winner of a trick captures every card in that group — including their own cards — your arranging choices actively control how many points stay on the line in each round.',
          'When a group is strong enough that you expect to win it (for instance, a low Troy like 2-2-2 in Group 1), your own three 2s contribute just 15 points to the pot — yet you still capture every 10-point Ace, King, or Queen your opponents played into Group 1. Low Troys are among the most profitable hands in the entire deck.',
          'Conversely, when a group looks hopelessly weak (for example, a low Indi like 8-6-3), those low cards cost the winner only 15 points from your seat instead of 30 points. That 15-point swing per deal adds up to 150 points over a ten-deal match.',
        ],
      },
      {
        id: 'trick-4-anchor',
        heading: 'Why Winning Group 4 Changes Entire Matches',
        paragraphs: [
          'Imagine two players finishing a deal: Player A wins Group 1 with a Troy of Queens, collecting 95 points, then loses Groups 2, 3, and 4. Player B loses Group 1, barely misses Group 2, and wins Group 4 with a pair of 10s plus two spare high cards, sweeping 125 points — outscoring the player who held the strongest hand on the table.',
          'Under classic descending order (Group 1 ≥ Group 2 ≥ Group 3 ≥ Group 4), you cannot deliberately hide a Troy in Group 4. What you can do is avoid bleeding out your Group 4 strength unnecessarily. For example, if you have a spare 10 or Jack sitting in a hopeless Group 3 Indi while Group 4 holds a borderline Pair, moving the higher card to the group where it either improves a win or preserves your descending-order legal split matters far more than chasing a flashy Group 1 tie-breaker.',
        ],
      },
      {
        id: 'score-gap-thinking',
        heading: 'Adjusting When Behind or Near 1,000',
        bullets: [
          {
            lead: 'Early match (0–500 pts):',
            text: 'Play steady, balanced arrangements. Aim for two winnable groups rather than starving Groups 2–4 to squeeze a tiny upgrade into Group 1.',
          },
          {
            lead: 'Near the finish line (850+ pts):',
            text: 'When you only need 85 points to cross 1,000, a single clean Group 1 win often seals the match immediately — prioritize an unbreakable Group 1 and dump minimum points into the trailing groups.',
          },
          {
            lead: 'Chasing a leader:',
            text: 'Keep high-point cards (10–A) out of groups you expect to lose, and protect a strong Group 3/4 combo when the table tends to burn its best hands early.',
          },
        ],
      },
      {
        id: 'worked-example',
        heading: 'Worked Point Comparison',
        paragraphs: [
          'Suppose you hold 5-5-5, 10-9-8 (mixed), Q-Q-2, and K-J-4-3. Keeping 5-5-5 in Group 1 gives you a Troy for just 15 of your own points. Putting 10-9-8 (Run, 20 pts) in Group 2, Q-Q-2 (Pair, 25 pts) in Group 3 — wait: remember Pair is weaker than Run, so Q-Q-2 safely follows 10-9-8! Finally, K-J-4-3 (Indi, 30 pts) fills Group 4.',
          'Notice how cleanly every legal order check passes (Troy > Run > Pair > Indi), and your low 5-5-5 captures high-value opponent Group 1s while costing you almost nothing if someone happens to hold 6-6-6.',
        ],
      },
    ],
  },
  {
    slug: 'group-4-kicker-strategy',
    title: 'Group 4 Explained: 4 Cards, Best-3 Subset & Kicker Math',
    metaDescription:
      'Understand exactly how Hazari evaluates your 4-card final group, why your 4th card can make or break descending-order legality, and how to pick it wisely.',
    category: 'Strategy',
    readTime: '5 min read',
    published: '2026-12-22',
    summary:
      'Group 4 is the only 4-card group in Hazari. Knowing how its best 3-card subset is scored lets you squeeze extra strength and points out of every deal.',
    relatedSlugs: [
      'hazari-scoring-strategy',
      'common-hazari-mistakes',
      'hazari-hand-rankings-odds',
    ],
    sections: [
      {
        id: 'how-group-4-is-judged',
        heading: 'How a 4-Card Group Is Evaluated',
        paragraphs: [
          'When Group 4 is revealed, every player places 4 cards face up — not 3. To compare hands fairly against the same Troy-to-Indi ladder, Hazari checks all four possible 3-card subsets of those 4 cards (C(4, 3) = 4 subsets) and uses whichever 3-card subset is strongest.',
          'Crucially, the leftover 4th card is not thrown away: all four cards count toward the trick total. That makes Group 4 both a 3-card showdown and the single richest pot on the table.',
        ],
      },
      {
        id: 'four-subset-example',
        heading: 'Seeing All Four Subsets in Action',
        paragraphs: [
          'Say your Group 4 holds K♠, K♥, 9♣, and 4♦. Its four possible 3-card subsets are:',
        ],
        table: {
          headers: ['Subset Dropped', '3 Cards Evaluated', 'Hand Tier', 'Result'],
          rows: [
            ['Drop 4♦', 'K♠ K♥ 9♣', 'Pair of Ks (9 kicker)', 'Best — used for showdown'],
            ['Drop 9♣', 'K♠ K♥ 4♦', 'Pair of Ks (4 kicker)', 'Weaker kicker'],
            ['Drop K♥', 'K♠ 9♣ 4♦', 'Indi (K-high)', 'Much weaker'],
            ['Drop K♠', 'K♥ 9♣ 4♦', 'Indi (K-high)', 'Much weaker'],
          ],
        },
        callout: {
          tone: 'tip',
          title: 'What Your Opponent Sees',
          text: 'Your 4♦ still stays in the pot (adding 5 pts to the total, so this group contributes 10+10+5+5 = 30 pts), while your showdown rank is Pair of Kings with a 9 kicker.',
        },
      },
      {
        id: 'accidental-stronger-hand',
        heading: 'The Accidental Rule-Break Trap',
        paragraphs: [
          'Because Group 4 automatically promotes its strongest 3-card subset, a harmless-looking leftover card can accidentally make Group 4 stronger than Group 3 — violating classic descending order (Group 1 ≥ Group 2 ≥ Group 3 ≥ Group 4).',
          'For example, suppose your Group 3 is a Pair of 7s with a Jack kicker (7-7-J), and your Group 4 starts as 7-7-5. Dropping a stray Queen into Group 4 suddenly creates the subset 7-7-Q, which beats Group 3 (7-7-J)!',
          'Another sneaky case happens with flushes: if you park 9♠ 5♠ 2♠ alongside a stray A♥ in Group 4, the engine ignores the A♥ and sees the 3-card Colour (9♠ 5♠ 2♠). If your Group 3 was only a Pair, that hidden Colour makes Group 4 stronger than Group 3 and breaks descending order.',
        ],
      },
      {
        id: 'choosing-the-4th-card',
        heading: 'Smart Ways to Pick Your 4th Card',
        bullets: [
          {
            lead: 'Upgrade a kicker for free:',
            text: 'If Group 4 holds a Pair with a weak 4 kicker and Group 3 has an unneeded 9 sitting inside a losing Indi, swapping the 9 into Group 4 improves your Group 4 showdown without weakening Group 3 — just confirm Group 3 stays at least as strong as Group 4.',
          },
          {
            lead: 'Complete a hidden Pair or Run:',
            text: 'Whenever you have three mismatched cards in Group 4 plus one duplicate rank sitting spare in another group that does not hurt that group, moving it into Group 4 converts a weak Indi into a strong Group 4 Pair.',
          },
          {
            lead: 'Minimize wasted 10-point cards:',
            text: 'If Group 4 is hopelessly weak (like 8-6-4-2), resist parking a loose 10 or Jack there if it can safely ride along inside a winning Group 1 or Group 2 — keeping 10 points out of a losing trick is as good as scoring 10 yourself.',
          },
        ],
      },
      {
        id: 'four-of-a-kind-note',
        heading: 'What If You Hold All Four Cards of a Rank?',
        paragraphs: [
          'Remember that 3.42% of random 13-card hands contain four cards of the same rank. Putting all four into Group 4 is usually illegal in classic descending Hazari unless your first three groups are ALL higher Troys (which is practically impossible!).',
          'Instead, place three of them as a Troy in Group 1, and use the fourth copy as a high kicker or to pair up somewhere else. Never waste four matching cards in one group.',
        ],
      },
    ],
  },
  {
    slug: 'a-2-3-run-ranking-explained',
    title: 'A-2-3 Run vs K-Q-J: Why Ace-Low Is #2 in Hazari',
    metaDescription:
      'Clear up the most common argument at Hazari tables: exact Run rankings from A-K-Q and A-2-3 down to 4-3-2, and why K-A-2 does not count as a Run.',
    category: 'Rules',
    readTime: '4 min read',
    published: '2026-12-22',
    summary:
      'Few rules spark louder debates than A-2-3 versus K-Q-J and K-A-2. Here is the exact classic hierarchy and the regional variations you should agree on before deal one.',
    relatedSlugs: [
      'hazari-hand-rankings-odds',
      'hazari-regional-variations',
      'hazari-glossary',
    ],
    sections: [
      {
        id: 'exact-sequence-order',
        heading: 'The 12 Valid Runs in Classic Hazari',
        paragraphs: [
          'In classic South Asian Hazari (and closely related Teen Patti), there are exactly 12 valid three-card sequential ranks — both for Colour Runs (same suit) and plain Runs (mixed suits):',
        ],
        table: {
          headers: ['Rank Order', 'Sequence', 'Notes'],
          rows: [
            ['1 (Highest)', 'A - K - Q', 'Top possible Run / Colour Run'],
            ['2', 'A - 2 - 3', 'Ranks immediately BELOW A-K-Q and ABOVE K-Q-J'],
            ['3', 'K - Q - J', 'Third highest sequence'],
            ['4', 'Q - J - 10', 'Standard middle-high sequence'],
            ['5–11', 'J-10-9 down to 5-4-3', 'Ordered by top card'],
            ['12 (Lowest)', '4 - 3 - 2', 'Lowest valid Run'],
          ],
        },
        callout: {
          tone: 'warn',
          title: 'Invalid Sequence: K-A-2',
          text: 'Wrapping around the Ace (K-A-2) is NOT a Run in classic Hazari. It evaluates as an Ace-high Indi (A-K-2).',
        },
      },
      {
        id: 'why-a-2-3-sits-second',
        heading: 'Why A-2-3 Beats K-Q-J',
        paragraphs: [
          'Many Western poker players assume A-2-3 is the weakest straight (the "wheel") because it loses to 6-5-4 in Texas Hold’em. Hazari comes from a different lineage where the Ace retains tremendous dual power: it acts as the strongest card in the deck AND leads the lowest three-card sequence.',
          'Because A-2-3 contains an Ace while K-Q-J only tops out at a King, classic tables place A-2-3 directly beneath A-K-Q. That rule is baked into both our Solo Play and Friend Room engines so online results match traditional tables.',
        ],
      },
      {
        id: 'color-run-ties',
        heading: 'How Suit Ties Are Handled',
        paragraphs: [
          'In classic Hazari, suits carry no hierarchy: Spades do not outrank Hearts, Diamonds, or Clubs. So A♠ 2♠ 3♠ and A♥ 2♥ 3♥ are exactly equal in strength.',
          'That means if you hold A-2-3 of Spades and an opponent plays K-Q-J of Diamonds, your A-2-3 wins decisively because sequence tier comes first — suits never break ties between equal Runs.',
        ],
      },
      {
        id: 'regional-caveats',
        heading: 'House Rules Worth Confirming Early',
        bullets: [
          {
            lead: 'A-2-3 as #2 vs lowest:',
            text: 'Almost every classic Bangladeshi, Assamese, and West Bengal table ranks A-2-3 #2 (right behind A-K-Q). A small minority of poker-influenced groups play A-2-3 lowest — always ask before the first deal.',
          },
          {
            lead: 'Allowing K-A-2 (round-the-corner):',
            text: 'Non-standard in Hazari, though occasional casual family groups allow it. Confirm whether wrapping around Ace is off limits (standard) before shuffling.',
          },
          {
            lead: 'Example clash:',
            text: 'If Player 1 reveals K♠ Q♥ J♣ and Player 2 reveals A♦ 2♣ 3♠, Player 2 wins the trick cleanly under classic Hazari because A-2-3 ranks above K-Q-J. If Player 3 reveals K♥ A♣ 2♦, Player 3 loses to both because K-A-2 is only an Ace-high Indi.',
          },
        ],
      },
      {
        id: 'quick-comparison-indis',
        heading: 'Quick Reference: Runs vs Colours vs Indis',
        paragraphs: [
          'Remember that even the lowest mixed-suit Run (4-3-2) outranks the highest plain Colour (A-K-J of one suit). Likewise, even the lowest Colour Run (4-3-2 of Hearts) outranks the highest mixed-suit Run (A-K-Q mixed). Whenever you spot an Ace, 2, and 3 in your dealt cards, check immediately whether they share a suit — A-2-3 suited is the second-strongest Colour Run in the entire deck.',
        ],
      },
    ],
  },
  {
    slug: 'hazari-regional-variations',
    title: 'Hazari Regional Variations: Assam, West Bengal, Bangladesh & Nepal',
    metaDescription:
      'Compare common Hazari house rules across Assam, West Bengal, Bangladesh, and Nepal — covering descending order, ties, target scores, and sudden death.',
    category: 'Variations',
    readTime: '6 min read',
    published: '2026-12-22',
    summary:
      'Like most beloved folk card games, Hazari changes slightly from town to town. Here is what stays universal and what shifts across regions and living rooms.',
    relatedSlugs: [
      'a-2-3-run-ranking-explained',
      'two-and-three-player-hazari',
      'card-night-scorekeeping-guide',
    ],
    sections: [
      {
        id: 'universal-core',
        heading: 'What Stays the Same Almost Everywhere',
        paragraphs: [
          'Regardless of whether you sit down at a tea stall in Guwahati, a family porch in Kolkata, or a campus dorm in Dhaka, the core spine of Hazari is unmistakable: one standard 52-card deck, four groups arranged 3-3-3-4, the six-tier Troy-to-Indi ladder, 10-point high cards (A–10) and 5-point low cards (2–9) adding up to 360 points, and a race toward 1,000.',
        ],
      },
      {
        id: 'regional-comparison',
        heading: 'Common Differences Between Tables',
        table: {
          headers: ['Rule Area', 'Classic Standard', 'Common House Variation'],
          rows: [
            ['Group ordering', 'Strictly descending (G1 ≥ G2 ≥ G3 ≥ G4)', 'Free order (play any group first — rare)'],
            ['A-2-3 Run rank', '2nd highest (below A-K-Q, above K-Q-J)', 'Lowest Run (poker-style house rule)'],
            ['Trick ties', 'Split points or last-revealed wins', 'First-to-reveal wins, or carryover pot'],
            ['Target score', '1,000 points (Hazari)', '500 pts (quick) or 1,500 pts (marathon)'],
            ['Negative / penalty', 'Invalid arrangement must be fixed before play', 'Forfeit trick if caught out of order'],
            ['High-card scoring', '10–A = 10 pts, 2–9 = 5 pts (360-pt deal)', 'Some tables score 2–10 = 5 pts, J–A = 10 pts (340-pt deal)'],
          ],
        },
      },
      {
        id: 'descending-order-importance',
        heading: 'Why Descending Order Defines Classic Hazari',
        paragraphs: [
          'In classic play, forcing Group 1 ≥ Group 2 ≥ Group 3 ≥ Group 4 is what creates the game’s signature tension. Everyone must lead with their strongest combination right away, so revealing Group 1 gives an immediate read on the table’s ceiling.',
          'Without descending order, players could bluff by dumping junk on Group 1 and hiding a Troy in Group 4 to steal the 16-card pot. Some friends enjoy that bluffing game as a variant, while classic Hazari keeps descending order strict so skill lives inside honest balancing and kicker math.',
        ],
      },
      {
        id: 'handling-ties',
        heading: 'Tie-Breaking Options Around Physical Tables',
        bullets: [
          {
            lead: 'Split points evenly:',
            text: 'If two players tie with identical A-K-Q mixed Runs on a 90-point trick, each takes 45 points. Total deal score remains exactly 360, making scorekeeper verification effortless.',
          },
          {
            lead: 'Last to reveal wins:',
            text: 'Rewarding the player who acted later avoids half-points when someone doesn’t want decimals or fractions in a notebook.',
          },
          {
            lead: 'Carryover pot:',
            text: 'Used by dramatic house tables — the tied cards stay in the center and the winner of the next group takes both tricks together.',
          },
        ],
      },
      {
        id: 'sudden-death',
        heading: 'Endgame Ties & Sudden Death',
        paragraphs: [
          'Because Hazari scores are tallied at the end of a full four-group deal (never mid-deal unless specified), two players can cross 1,000 points during the same deal and finish dead even. Most tables play a single extra Sudden Death deal where highest score takes the match, keeping the ending fair and dramatic.',
        ],
      },
    ],
  },
  {
    slug: 'two-and-three-player-hazari',
    title: 'Playing Hazari With 2 or 3 Players (No Bots Needed)',
    metaDescription:
      'How 2-player (26 cards) and 3-player (39 cards) Hazari work cleanly without dummy hands or AI bots, including adjusted deal totals and strategy shifts.',
    category: 'Variations',
    readTime: '5 min read',
    published: '2026-12-22',
    summary:
      'You do not need four people to enjoy real Hazari. Here is how smaller tables deal cleanly, how averages change, and why 2-player strategy feels totally different.',
    relatedSlugs: [
      'hazari-scoring-strategy',
      'hazari-regional-variations',
      'card-night-scorekeeping-guide',
    ],
    sections: [
      {
        id: 'how-dealing-works',
        heading: '13 Cards Each — Leave the Rest Undealt',
        paragraphs: [
          'Whenever only 2 or 3 friends are free, resist the temptation to deal the whole 52-card deck (which breaks the 3-3-3-4 group format). Instead, give each real player exactly 13 random cards and leave the remaining cards face down out of play for that deal.',
          'Nobody gets to peek at the undealt pile until the deal finishes — that uncertainty keeps counting sharp and guarantees no card-tracking advantage.',
        ],
        table: {
          headers: ['Players', 'Cards Dealt', 'Undealt Cards', 'Expected Deal Total', 'Target Score Tip'],
          rows: [
            ['2 Players', '26 cards', '26 cards', '~180 pts avg', '500–1,000 pts'],
            ['3 Players', '39 cards', '13 cards', '~270 pts avg', '750–1,000 pts'],
            ['4 Players', '52 cards', '0 cards', 'Exact 360 pts', '1,000 pts (classic)'],
          ],
        },
        callout: {
          tone: 'info',
          title: 'Why Totals Vary at 2–3 Players',
          text: 'At 4 players, every deal sums to exactly 360 points because all 52 cards are in play. At 2 or 3 players, the sum depends on how many 10-point vs 5-point cards happened to be dealt that round.',
        },
      },
      {
        id: 'strategy-shift-2p',
        heading: 'How 2-Player Strategy Changes',
        paragraphs: [
          'In 4-player Hazari, you have to beat three opponents on every trick, so an average Pair often loses. Head-to-head against a single friend, your winning odds jump dramatically: even a solid Q-high Indi or low Pair frequently captures Trick 3 or Trick 4.',
          'Because only two players contribute to each trick, your own cards represent HALF of every pot. That makes point dumping twice as important — putting 10-point face cards into a losing Group 3 hurts far more proportionally than it does at a 4-player table.',
        ],
      },
      {
        id: 'strategy-shift-3p',
        heading: 'The 3-Player Sweet Spot',
        paragraphs: [
          'Three-player tables feel remarkably close to full Hazari: 75% of the deck is active, Pots stay juicy (averaging ~62 pts on Tricks 1–3 and ~83 pts on Trick 4), and three-way splits rarely happen. Many friend groups actually prefer 3-player rooms because turns move quickly and everyone stays locked in.',
        ],
      },
      {
        id: 'online-rooms',
        heading: 'Why Our Friend Rooms Stay 100% Human',
        paragraphs: [
          'In private Friend Rooms on this site, 2-player and 3-player tables deal strictly to the real humans sitting in the room with zero bots added. That mirrors how friends genuinely play around a table at home when the fourth person cancels.',
          'When deciding a target score for a shorter evening, 500 points works nicely for 2 players (typically 5–6 quick deals), while 750 or 1,000 points gives 3 players a full competitive session without dragging past bedtime.',
        ],
      },
      {
        id: 'worked-small-table-tip',
        heading: 'Quick Example: Counting Unknown Cards',
        paragraphs: [
          'With 26 undealt cards hidden at a 2-player table, you should never assume your Ace-high Pair is safe simply because you do not hold another Ace — there is still a roughly 50/50 split of which missing ranks landed in your friend’s hand versus the undealt deck. Play solid balanced splits across Groups 1–4 rather than gambling everything on one trick.',
        ],
      },
    ],
  },
  {
    slug: 'common-hazari-mistakes',
    title: '7 Common Hazari Mistakes Beginners Make (And How to Fix Them)',
    metaDescription:
      'Avoid the 7 biggest beginner mistakes in Hazari: over-stacking Group 1, breaking Pairs unnecessarily, ignoring Group 4’s 16-card pot, and point dumping errors.',
    category: 'Strategy',
    readTime: '6 min read',
    published: '2026-12-22',
    summary:
      'Most Hazari losses come not from bad deals, but from small arranging habits that bleed 20 to 40 points every single round.',
    relatedSlugs: [
      'hazari-scoring-strategy',
      'group-4-kicker-strategy',
      'hazari-hand-rankings-odds',
    ],
    sections: [
      {
        id: 'mistake-1',
        heading: '1. Making Group 1 Too Strong at the Cost of Everything Else',
        paragraphs: [
          'Beginners often dump every strong card they own into Group 1 to feel safe winning Trick 1. Remember: Trick 1 only pays ~83 points on average, while Trick 4 averages ~111 points. Winning Group 1 with an overkill A-A-A while leaving three weak Indis behind usually finishes last on the deal.',
        ],
      },
      {
        id: 'mistake-2',
        heading: '2. Forgetting Group 4 Holds 4 Cards (Not 3)',
        paragraphs: [
          'Treating Group 4 like a trash bin is the single most expensive habit in Hazari. Putting a loose 10, Jack, Queen, King, or Ace into a losing Group 4 donates 10 extra points directly to whichever opponent takes the largest pot of the deal.',
        ],
      },
      {
        id: 'mistake-3',
        heading: '3. Mistaking K-A-2 for a Run',
        paragraphs: [
          'In classic Hazari, K-A-2 does not wrap around. Players coming from other card games occasionally build K-A-2 thinking it beats K-Q-J, only to discover it drops all the way down to an Ace-high Indi and loses to even a Pair of 2s.',
        ],
      },
      {
        id: 'mistake-4',
        heading: '4. Leaving Illegal Group Order Until Reveal',
        paragraphs: [
          'Under descending-order rules (Group 1 ≥ Group 2 ≥ Group 3 ≥ Group 4), a tiny oversight — like giving Group 3 a lower Pair kicker than Group 4, or putting a Colour behind a Pair — invalidates your arrangement. Always double-check adjacent groups left to right before locking in.',
        ],
      },
      {
        id: 'mistake-5',
        heading: '5. Always Building the First Colour You Spot',
        paragraphs: [
          'Because every 13-card hand is guaranteed at least 4 cards of one suit, it is tempting to grab any three matching suits immediately. Sometimes splitting those suited cards actually unlocks a clean Run AND a Pair — beating a single mediocre Colour overall.',
        ],
      },
      {
        id: 'mistake-6',
        heading: '6. Ignoring Which Cards Score 10 vs 5 Points',
        paragraphs: [
          'Quickly scan your hand by point value, not just rank. A 10 scores the exact same 10 points as an Ace — double what a 9 scores. Throwing a 9 into a weak group costs half as much as throwing a 10.',
        ],
      },
      {
        id: 'mistake-7',
        heading: '7. Tracking Scores Without Checking the 360 Sum',
        paragraphs: [
          'At physical tables, mental arithmetic slips happen easily after a few loud rounds. Every full 4-player deal must add up to exactly 360 points. Checking that total immediately after each deal prevents end-of-night disputes near 1,000.',
        ],
        callout: {
          tone: 'tip',
          title: 'Quick Fix',
          text: 'Use the Score Tracker on our homepage during physical card nights — it saves locally after every round and keeps rankings and round history transparent for everyone.',
        },
      },
    ],
  },
  {
    slug: 'hazari-vs-call-break-vs-29',
    title: 'Hazari vs Call Break vs 29: Which South Asian Card Game Fits Your Group?',
    metaDescription:
      'Side-by-side comparison of Hazari (1000), Call Break (Lakadi), and 29 — deck size, player count, luck vs skill, average game length, and difficulty.',
    category: 'Related Games',
    readTime: '5 min read',
    published: '2026-12-22',
    summary:
      'Three iconic card games dominate living rooms across Bangladesh, Northeast India, West Bengal, and Nepal. Here is how they differ so you can pick the right one tonight.',
    relatedSlugs: [
      'how-to-play-call-break',
      'how-to-play-29-card-game',
      'card-night-scorekeeping-guide',
    ],
    sections: [
      {
        id: 'quick-comparison',
        heading: 'At-a-Glance Comparison',
        table: {
          headers: ['Feature', 'Hazari (1000)', 'Call Break (Lakadi)', '29 Card Game'],
          rows: [
            ['Players', '4 classic (works with 2–3)', '4 (strictly)', '4 in 2 fixed teams'],
            ['Deck', '52 cards', '52 cards', '32 cards (7 through A)'],
            ['Core Format', 'Arrange 3-3-3-4 privately', 'Bid tricks, follow suit', 'Bid target, hidden trump'],
            ['Trump Suit', 'None', 'Spades always trump', 'Chosen by highest bidder'],
            ['Typical Match Length', '20–35 min', '15–25 min', '15–30 min'],
            ['Skill Focus', 'Hand construction & point math', 'Trick estimation & card counting', 'Partnership signaling & deduction'],
            ['Best Group Vibe', 'Relaxed chatty nights', 'Fast competitive individual play', 'Sharp team banter'],
          ],
        },
      },
      {
        id: 'when-to-pick-hazari',
        heading: 'Pick Hazari When...',
        paragraphs: [
          'You want everyone thinking and arranging at their own pace with zero pressure to memorize every card played five tricks ago. Hazari also shines when only 2 or 3 friends show up, because you never need a substitute player or complicated dummy rules.',
          'It is also the friendliest game for mixed-experience living rooms: once a newcomer understands the 3-3-3-4 split and the Troy-to-Indi ladder, they can play immediately while chatting and enjoying the evening.',
        ],
      },
      {
        id: 'when-to-pick-call-break',
        heading: 'Pick Call Break When...',
        paragraphs: [
          'You have exactly four competitive players who love crisp, fast trick-taking rounds with a clear penalty for over- or under-bidding. Because Spades are always trump and there are no partnership secrets, Call Break takes just two minutes to teach to newcomers.',
          'The permanent Spades trump rule also creates thrilling late-round moments when players realize who still holds the last high Spade and can steal a trick that looked locked up.',
        ],
      },
      {
        id: 'when-to-pick-29',
        heading: 'Pick 29 When...',
        paragraphs: [
          'You have four regulars who love memory, deduction, and sitting across from a trusted partner. With only 32 cards and a hidden trump suit revealed mid-round, 29 rewards intense focus and delivers dramatic swings.',
          'Because Jacks (3 pts) and Nines (2 pts) dominate the scoring table, new players get a fun mental twist switching away from Ace-high intuition toward counting point-heavy tricks.',
        ],
      },
      {
        id: 'switching-mid-night',
        heading: 'Great Rotation for a Single Card Night',
        bullets: [
          {
            lead: 'Warm-up (15 min):',
            text: 'Start with a quick 5-round Call Break or 500-point Hazari while everyone settles in and snacks arrive.',
          },
          {
            lead: 'Main event (30–40 min):',
            text: 'Run a full 1,000-point Hazari match — or swap to 29 if your group wants sharp 2v2 partnership banter.',
          },
          {
            lead: 'If someone leaves early:',
            text: 'Transition straight into 3-player or 2-player Hazari without needing to hunt for a fourth seat.',
          },
        ],
      },
    ],
  },
  {
    slug: 'how-to-play-call-break',
    title: 'How to Play Call Break (Lakadi): Complete Rules & Scoring',
    metaDescription:
      'Learn Call Break card game rules from scratch: dealing 13 cards, bidding tricks, Spades as permanent trump, mandatory over-trumping, and 5-round scoring.',
    category: 'Related Games',
    readTime: '6 min read',
    published: '2026-12-22',
    summary:
      'Call Break (also known as Lakadi) is the fastest 4-player trick-taking classic across South Asia. Here are the exact rules, bidding logic, and decimal scoring system.',
    relatedSlugs: [
      'hazari-vs-call-break-vs-29',
      'how-to-play-29-card-game',
      'card-night-scorekeeping-guide',
    ],
    sections: [
      {
        id: 'setup-and-trump',
        heading: 'Setup & Permanent Trump',
        paragraphs: [
          'Call Break uses a standard 52-card deck for strictly 4 individual players (no teams). Every player receives 13 cards face down, dealt counterclockwise or clockwise depending on local tradition. Ace is high in every suit down to 2.',
          'Spades are permanently the trump suit for every single round. Unlike 29 or Bridge, nobody chooses a new trump.',
        ],
      },
      {
        id: 'calling-tricks',
        heading: 'Calling (Bidding) Your Tricks',
        paragraphs: [
          'After checking their 13 cards, each player calls a number between 1 and 13 (most often 1 to 8) predicting the minimum number of tricks they will win in that round. If a player has an exceptionally weak hand with no Spades and no face cards, local rules sometimes allow a redeal before play starts.',
        ],
      },
      {
        id: 'trick-rules',
        heading: 'Playing a Trick (Must Beat If Able)',
        ordered: [
          'The player to the dealer’s right leads any card to start Trick 1.',
          'Each subsequent player MUST follow the led suit if they hold any card of that suit.',
          'If you have the led suit AND hold a card higher than the current winning card of that suit, classic Call Break requires you to play a higher card (must beat).',
          'If you are void in the led suit, you MUST play a Spade (trump) if you hold one — and if someone already trumped, you must play a higher Spade if possible.',
          'Only when void in both the led suit and higher trumps may you discard any card.',
          'The winner of the trick leads the next trick until all 13 tricks finish.',
        ],
      },
      {
        id: 'scoring-system',
        heading: 'Classic Decimal Scoring',
        paragraphs: [
          'Matches usually run for 5 rounds. At the end of each round, compare each player’s call against actual tricks won:',
        ],
        table: {
          headers: ['Scenario', 'Call', 'Tricks Won', 'Round Score'],
          rows: [
            ['Made exact call', '4', '4', '+4.0'],
            ['Over-trick bonus (+0.1 each)', '4', '6', '+4.2'],
            ['Missed call (negative call)', '4', '3', '-4.0'],
            ['Big miss', '5', '2', '-5.0'],
          ],
        },
        callout: {
          tone: 'info',
          title: 'Why Over-Tricks Only Pay 0.1',
          text: 'Under-bidding to grab easy 0.1 bonuses quickly falls behind aggressive accurate bidders. Still, calling 5 when you might take 4 risks a huge -5.0 swing — balance caution and ambition!',
        },
      },
      {
        id: 'beginner-tips',
        heading: 'Three Quick Call Break Tips',
        bullets: [
          {
            lead: 'Count your Spade length:',
            text: 'Four or more Spades give you strong control over void suits late in the round.',
          },
          {
            lead: 'Value Kings carefully:',
            text: 'An unguarded single King can fall to an Ace on Trick 1 — usually count it as half a trick unless you hold the suit length.',
          },
          {
            lead: 'Track high Aces and Spades:',
            text: 'Once the Ace and King of a suit disappear, a humble Queen or Jack suddenly becomes a guaranteed winner.',
          },
        ],
      },
    ],
  },
  {
    slug: 'how-to-play-29-card-game',
    title: 'How to Play 29: Rules, Card Points, Bidding & Hidden Trump',
    metaDescription:
      'Complete guide to the 29 South Asian partnership card game: 32-card deck ranking (J-9-A-10), 28+1 point system, hidden trump bidding, and common signals.',
    category: 'Related Games',
    readTime: '7 min read',
    published: '2026-12-22',
    summary:
      '29 is a high-tension partnership trick-taking game using a stripped 32-card deck where Jacks and Nines outrank Aces and the trump suit stays secret until needed.',
    relatedSlugs: [
      'hazari-vs-call-break-vs-29',
      'how-to-play-call-break',
      'card-night-scorekeeping-guide',
    ],
    sections: [
      {
        id: 'deck-and-points',
        heading: 'The 32-Card Deck & Unusual Ranking',
        paragraphs: [
          '29 is played by 4 players in two fixed partnerships sitting across from each other. Remove all 2s, 3s, 4s, 5s, and 6s from a standard deck so only 32 cards remain (7 through A in each suit).',
          'The ranking order shocks newcomers at first because Jack is the highest card in every suit and Nine is second:',
        ],
        table: {
          headers: ['Rank (High → Low)', 'Points Each', 'Total in Deck (4 suits)'],
          rows: [
            ['Jack (J)', '3 pts', '12 pts'],
            ['Nine (9)', '2 pts', '8 pts'],
            ['Ace (A)', '1 pt', '4 pts'],
            ['Ten (10)', '1 pt', '4 pts'],
            ['K, Q, 8, 7', '0 pts', '0 pts'],
            ['Last Trick Bonus', '+1 pt', '1 pt (total 29!)'],
          ],
        },
        callout: {
          tone: 'info',
          title: 'Where the Name "29" Comes From',
          text: 'The 32 cards themselves contain 28 points (12 + 8 + 4 + 4). Winning the 8th and final trick awards 1 extra point — bringing the maximum total to 29.',
        },
      },
      {
        id: 'dealing-and-bidding',
        heading: 'Two-Phase Deal & Bidding (16 to 28)',
        ordered: [
          'Phase 1: Deal 4 cards to each player (half hands).',
          'Players bid how many points their partnership can capture, starting at 16 and going up to 28 (or 29 at some tables).',
          'The winning bidder secretly writes down or places a face-down card to select the hidden trump suit without showing anyone else.',
          'Phase 2: Deal the remaining 4 cards to each player so everyone holds 8 cards total.',
        ],
      },
      {
        id: 'revealing-trump',
        heading: 'How Hidden Trump Gets Revealed',
        paragraphs: [
          'Play starts normally with players following suit. When any player is void in the led suit, they may ask the bidder to reveal the hidden trump suit. Once revealed, the trump suit applies immediately — and the player who requested it must play a trump card on that trick if they hold one.',
          'Before trump is revealed, the suit remains secret, creating tense bluffing moments where players try to cash side-suit Jacks and Nines safely.',
        ],
      },
      {
        id: 'game-scoring',
        heading: 'Winning & Keeping Match Score',
        paragraphs: [
          'A match is usually tracked with Red and Black sixes (or simply on paper / score tracker) to +6 game points or -6. If the bidding team captures at least as many points as they bid, they gain +1 game point; if they fall short, they lose -1 game point. Many tables also allow Doubling (×2) and Redoubling (×4) for daring calls.',
        ],
      },
      {
        id: 'special-bonuses',
        heading: 'Optional Classic Rule: Marriage (Pair of K + Q)',
        paragraphs: [
          'If a player holds both the King and Queen of the trump suit once trump is revealed, classic tables award "Marriage" (or "Pair"): subtracting 4 points from the bidders’ target if held by the bidders, or adding 4 points if held by the defenders. Confirm whether Marriage is active before deal one.',
        ],
      },
    ],
  },
  {
    slug: 'card-night-scorekeeping-guide',
    title: 'How to Host a Smooth Card Night & Keep Fair Scores',
    metaDescription:
      'Practical tips for hosting Hazari, Call Break, or 29 nights with friends — setting house rules, verifying the 360 sum, handling late arrivals, and settling ties cleanly.',
    category: 'Hosting',
    readTime: '5 min read',
    published: '2026-12-22',
    summary:
      'Good card nights stay light, fair, and drama-free. A two-minute pre-game checklist prevents every classic rule argument before the first card hits the table.',
    relatedSlugs: [
      'hazari-regional-variations',
      'two-and-three-player-hazari',
      'hazari-vs-call-break-vs-29',
    ],
    sections: [
      {
        id: 'two-minute-checklist',
        heading: 'The Two-Minute Rule Checklist',
        paragraphs: [
          'Even lifelong friends carry slightly different habits from home or college. Saying these four lines out loud before deal one saves half an hour of debate later:',
        ],
        ordered: [
          'Target score: 500 (quick), 1,000 (classic), or 1,500 (long session)?',
          'Group order: Classic descending (G1 ≥ G2 ≥ G3 ≥ G4) enforced?',
          'Sequence order: A-2-3 ranks #2 beneath A-K-Q, and K-A-2 does NOT wrap?',
          'Trick ties: Split points evenly, or last-to-reveal wins?',
        ],
      },
      {
        id: 'verify-every-deal',
        heading: 'The Golden Rule of Hazari Scorekeeping: Check 360',
        paragraphs: [
          'At a full 4-player table, add all four round scores together before reshuffling. If the sum is 350 or 370 instead of 360, someone miscounted a 10 as a 5 (or vice versa) — catching it right while the tricks sit in front of you takes five seconds. Catching it three deals later is nearly impossible.',
        ],
        callout: {
          tone: 'tip',
          title: 'Fast Counting Shortcut',
          text: 'Sort each captured trick into two quick stacks: high cards (A, K, Q, J, 10) counted by tens, and low cards (2–9) paired off into 10-point couples. Counting takes less than 5 seconds per player.',
        },
      },
      {
        id: 'late-arrivals',
        heading: 'Handling Someone Joining Mid-Session',
        paragraphs: [
          'If a friend drops in when you are halfway to 1,000, the cleanest approach is starting a fresh mini-match or letting them play for fun in the next round. For 3 → 4 player Hazari transitions, adding the fourth player seamlessly shifts from 39 dealt cards to all 52 — just make sure everyone agrees how to reset the scoreboard.',
        ],
      },
      {
        id: 'handling-ties-and-disputes',
        heading: 'Settling Common Table Disagreements Calmly',
        bullets: [
          {
            lead: 'Dropped or exposed card during deal:',
            text: 'If a single card flips face up accidentally, most tables simply finish the deal unless two or more cards show, in which case redeal immediately.',
          },
          {
            lead: 'Out-of-order group discovered before reveal:',
            text: 'Allow the player to quietly swap cards back into descending order before Trick 1 starts — no need to spoil a friendly night over an honest slip.',
          },
          {
            lead: 'Two players pass 1,000 on the same deal:',
            text: 'Finish scoring the full deal first! Highest total wins. Only if two players are tied to the exact point do you deal one Sudden Death tie-breaker round.',
          },
        ],
      },
      {
        id: 'keep-it-friendly',
        heading: 'Keeping the Evening Casual & Welcoming',
        bullets: [
          {
            lead: 'Zero-money rule:',
            text: 'Keeping card nights strictly recreational protects friendships and keeps new players excited to learn instead of nervous about mistakes.',
          },
          {
            lead: 'Rotate the dealer and scorekeeper:',
            text: 'Sharing responsibilities lets everyone relax, chat, and check scores together transparently.',
          },
          {
            lead: 'Use a shared screen or phone tracker:',
            text: 'A single clean scoreboard on the table eliminates crumpled paper scraps and illegible pencil edits.',
          },
        ],
      },
    ],
  },
  {
    slug: 'hazari-glossary',
    title: 'Complete Hazari Card Game Glossary (A–Z Terms Explained)',
    metaDescription:
      'Quick reference dictionary of every Hazari card game term: Troy, Trail, Colour Run, Run, Colour, Pair, Indi, Kicker, 3-3-3-4, Sudden Death, and more.',
    category: 'Rules',
    readTime: '4 min read',
    published: '2026-12-22',
    summary:
      'New to Hazari or teaching a friend from another region? Here is every common term used around South Asian Hazari tables explained in plain English.',
    relatedSlugs: [
      'hazari-hand-rankings-odds',
      'a-2-3-run-ranking-explained',
      'hazari-regional-variations',
    ],
    sections: [
      {
        id: 'hand-terms',
        heading: 'Hand & Ranking Terms',
        bullets: [
          {
            lead: 'Troy (also Trail / Trio / Set):',
            text: 'Three cards of the exact same rank (e.g., 9♠ 9♥ 9♦). Highest tier in classic Hazari.',
          },
          {
            lead: 'Colour Run (also Pure Sequence / Straight Flush):',
            text: 'Three consecutive cards of the same suit (e.g., 10♥ J♥ Q♥). Second-highest tier.',
          },
          {
            lead: 'Run (also Sequence / Straight):',
            text: 'Three consecutive cards of mixed suits (e.g., A♠ 2♦ 3♣). Third-highest tier.',
          },
          {
            lead: 'Colour (also Flush):',
            text: 'Three non-consecutive cards of the same suit (e.g., K♦ 8♦ 4♦). Fourth-highest tier.',
          },
          {
            lead: 'Pair (also Double):',
            text: 'Two cards of matching rank plus one unmatched kicker (e.g., J♣ J♥ 5♠). Fifth-highest tier.',
          },
          {
            lead: 'Indi (also High Card / Top Card):',
            text: 'Any three unmatched cards that do not form a higher tier; compared from the highest card down.',
          },
        ],
      },
      {
        id: 'table-terms',
        heading: 'Gameplay & Structure Terms',
        bullets: [
          {
            lead: 'Hazari:',
            text: 'Derived from the word "hazar" meaning one thousand — referring to the standard 1,000-point winning target.',
          },
          {
            lead: '3-3-3-4 Split:',
            text: 'The mandatory way to partition 13 dealt cards into three 3-card groups (Groups 1–3) and one 4-card group (Group 4).',
          },
          {
            lead: 'Descending Order:',
            text: 'The classic rule requiring Group 1 ≥ Group 2 ≥ Group 3 ≥ Group 4 in hand strength.',
          },
          {
            lead: 'Kicker:',
            text: 'The spare unmatched card accompanying a Pair (used to break ties between two Pairs of the same rank).',
          },
          {
            lead: 'Best-3 Subset:',
            text: 'The strongest 3-card combination found inside a player’s 4-card Group 4, used to decide Trick 4.',
          },
          {
            lead: 'Point Density:',
            text: 'How many 10-point high cards (A, K, Q, J, 10) vs 5-point low cards (2–9) sit inside a group.',
          },
          {
            lead: '360 Sum Check:',
            text: 'Quick end-of-deal verification confirming all four players’ scores add up to exactly 360 in a full 52-card deal.',
          },
          {
            lead: 'Sudden Death:',
            text: 'An extra tie-breaker deal played when two or more players finish tied for first place past the target score.',
          },
        ],
      },
      {
        id: 'regional-terms',
        heading: 'Alternate Regional Names',
        paragraphs: [
          'Depending on where you learned, you might hear Hazari called "1000" or "Thousand Points", Troy called "Trail" or "Teen Patti Set", Colour Run called "Pakki" or "Pure", and Run called "Rummy" or "Sequence". All refer to the same classic card tiers.',
        ],
        bullets: [
          {
            lead: 'Lead / Turn Winner:',
            text: 'The player who won the previous group reveal and therefore flips their next group first in circular order.',
          },
          {
            lead: 'Undealt Pile (2–3 Players):',
            text: 'The leftover 26 or 13 cards kept face down out of play so every real player still arranges an exact 13-card hand.',
          },
          {
            lead: 'Point Dump:',
            text: 'Deliberately placing low 5-point cards (2–9) into a group you expect to lose so opponents collect fewer points from your seat.',
          },
          {
            lead: 'Round Total / Match Total:',
            text: 'Round total is the points captured in a single 4-group deal (360 at 4 players); match total accumulates across deals toward 1,000.',
          },
        ],
      },
    ],
  },
]

export function getGuideBySlug(slug) {
  return GUIDES.find((g) => g.slug === slug) || null
}

export function getRelatedGuides(guide, limit = 3) {
  if (!guide?.relatedSlugs?.length) return []
  return guide.relatedSlugs
    .map((slug) => GUIDES.find((g) => g.slug === slug))
    .filter(Boolean)
    .slice(0, limit)
}
