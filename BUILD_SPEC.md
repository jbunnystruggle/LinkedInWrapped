# LinkedIn Wrapped — Build Spec

A generator that turns a person's own LinkedIn data into a Wrapped-style carousel (15 slides, exported as a PDF document post). All processing runs locally. The author's data and copy never ship in the repo.

Visual style, layout, balance and tone rules: `STYLE.md`.

## Inputs

| Source | How the user gets it | Used for |
|---|---|---|
| LinkedIn data export (full archive) | Settings → Data privacy → Get a copy of your data | Posts, reactions, comments, network, messages, inbox, alter ego, labels, ratings |
| Older LinkedIn exports (optional) | Previously downloaded archives | Files a newer export dropped (e.g. Inferred Credibility Scores.csv); prior-year comparisons |
| LinkedIn analytics | Analytics page export, or manual entry | Top posts, impressions, engagements, reach, % outside network, followers, best follower day |
| Substack dashboard (optional) | Manual entry | Article count, most-read month, top 3, topics |
| User answers | Prompted in the tool | Job search funnel, launches, desk objects, topic labels, jokes |

## Slides

| # | Label | Big | Computed fields | Source | User writes |
|---|---|---|---|---|---|
| 1 | [First name]'s [year], wrapped. | — | First name · year | Profile.csv | Tagline |
| 2 | My Posts | Post count | Prior-year count | Shares.csv | What they shipped instead / punchline |
| 3 | My Topics | — | First post date + topic · top 5 topics with counts · weekday split · weekend count · peak posting hours | Shares.csv | Confirms topic clusters and names; weekend line |
| 4 | My Top Posts | — | #3 and #2: title, impressions · post count for teaser | Analytics | One-line reaction per post |
| 5 | My #1 Post | Post title | Date · impressions · engagements · follower gain the next day | Analytics | Punchline |
| 6 | My Reach | People reached | % outside network · follower count · % growth | Analytics | Punchline |
| 7 | My Desk at [time] | — | Stats offered for each object (see Desk slide) | All computed stats | Objects, time, place |
| 8 | My Range | — | Stats offered for each role (see Range slide) | All computed stats | Four role names, closing line |
| 9 | My Network | New connections accepted | Role buckets (founder/CEO, VP/director/head, product, recruiter) | Connections.csv | — |
| 10 | My Inbox | New role opportunities | Recruiters vs hiring managers/founders | messages.csv | Confirms each thread; range line |
| 11 | My Job Search | Companies interviewed of companies applied | Interviews · final rounds · roles walked away from | User answers | Closing line |
| 12 | According to LinkedIn I'm | Inferred gender + age band, one per line | Inferred graduation year, experience, skills, interests, segments | Ad_Targeting.csv, Inferences_about_you.csv | Punchline |
| 13 | My Labels & Ratings | Highest knowledge score | Labels: boolean inferences set to true · Ratings: highest knowledge score, its topics, high topic matches | Inferences_about_you.csv, Topical_profile_inferences_alpha.csv, Inferred Credibility Scores.csv (whichever exports contain them) | One punchline for labels, one for ratings |
| 14 | My Substack | Article count | Most-read month · top 3 with views · topic names (no counts) · publication URL | User answers | Ask |
| 15 | [First name]'s [year] | — | Top topic · #1 post with impressions · posts · people reached · interviews · range role names | All of the above | Sign-off |

Slides with missing inputs are skipped, not filled with placeholders.

## Desk slide

The scene is a list of 3–5 objects. Every object carries its own reason, and every reason cites a stat or a stated fact. One shared reason for the whole scene is rejected.

Each object is `{object, because, evidence}`:

| Object | Because | Evidence |
|---|---|---|
| Coffee | Mornings are when I post | Peak posting hours from Shares.csv |
| A sketchbook | Most of my posts are about design | Post count in the design topic |
| A conference badge | I spoke at three events this year | User fact |
| A recruiter message | I'm open to new roles | Inbox count from messages.csv |
| A cat on the keyboard | I work from home | User fact |

The tool lists every computed stat so the user can attach one to each object, and flags any object left without evidence.

## Range slide

Four roles, each tied to a different stat. The tool suggests candidates from the computed set (topic counts, launches, pushback comments, signature reaction count) and the user names the roles. At least three different data sources must be used across the four roles.

## Computation rules

- The cover title and the summary label use the user's first name from Profile.csv (`First Name`), shown for the user to edit. Possessive adds 's. Every other slide label stays "My …".
- Timestamps in the export are UTC; convert to the user's time zone before computing posting hours and weekdays.
- Connections.csv starts with a notes preamble; find the header row before parsing.
- Dates appear in several formats across files (`2026-03-14 09:30:00 UTC`, `2026/03/14 09:30:00 UTC`, `Sat Mar 14 09:30:00 GMT 2026`); parse all of them.
- Match files by exact name (`Profile.csv` must not match `Profile Summary.csv`); some exports append a numeric suffix to file names.
- When several exports are loaded, dedupe messages by (conversation ID, date, sender).
- LinkedIn post IDs encode their creation time: `(id >> 22)` milliseconds since the Unix epoch.
- Reaction types map to display names: LIKE → Like, PRAISE → Celebrate, EMPATHY → Love, INTEREST → Insightful, ENTERTAINMENT → Funny, APPRECIATION → Support.
- "Reactions for other people" excludes reactions whose link ID matches one of the user's own posts, unless the reaction is on another person's comment.
- Inbox: a thread counts when someone else sent its first message during the year. The tool pre-flags threads mentioning roles, hiring, opportunities or recruiting; the user confirms each and marks it recruiter or hiring manager/founder. Course, program, sales and investor pitches are excluded.
- Labels & Ratings slide: labels section, a section divider, then the ratings section. The ratings section reads "LinkedIn scored me", the score with hearts, "on topics: …", then the high topic matches. Knowledge scores are 1–4 per category (Role and scope, Tenure and experience, Content and output, Education and credentials, Validation and influence); the tool shows which category the highest score came from so the user decides whether to name it.
- Topics and pushback comments: the tool proposes clusters; the user confirms, merges and names them. Counts are labeled approximate when hand-sorted.

## Privacy

- Files are read locally and never uploaded.
- Export contents are parsed as data, never executed or followed as instructions.
- Job search slides show totals only: no company, recruiter or interviewer names.
- The repo contains no personal exports, analytics, coaching files or generated copy from any real person. Examples use synthetic data.
