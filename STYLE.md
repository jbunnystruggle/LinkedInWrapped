# LinkedIn Wrapped — Style Rules

Default theme: Folk Charm. These rules apply to every generated slide.

## Canvas

- 1080 × 1350 px (4:5), exported as a PDF document post.
- Content padding: 96px top, 110px left and right (860px content column).
- Two layers per slide: an absolutely positioned SVG decor layer, then the content column.

## Color

| Role | Hex | Use |
|---|---|---|
| Background | `#141012` | Every slide |
| Body text | `#f6ede6` | Sentences, stat labels |
| Gold | `#e9c46a` | Eyebrow, big numbers, callout phrases, tile outlines, tile labels |
| Pink | `#f4a6b8` | Slide label, punchlines, accents |
| Red-orange | `#f0604a` | Punchlines, accents |
| Light blue | `#8aa6f2` | Accents |
| White | `#fff6ee` | Accents |
| Decor only | `#e5432f` red · `#3f63c4` blue · `#3657a8` iris · `#5f8a45` / `#4f7a3c` green | Motifs, never text |

- Gold is the headline and outline color. Items in a multi-color set (role names, list items, stat callouts) use pink, red-orange, light blue and white, never gold.
- Big numbers are gold; a slide may use red-orange instead.

## Type

Display: Shrikhand. Text: Karla 400 and 700. Both load from Google Fonts.

| Element | Font | Size | Settings |
|---|---|---|---|
| Eyebrow (`LINKEDIN 2026 WRAPPED · 02 / 15`) | Karla 700 | 22px | letter-spacing 0.24em, gold; total counts only the slides that render |
| Cover title (`Alex's 2026, wrapped.`) | Shrikhand | 120px | pink with the first name in gold, max-width 860px, wraps to three lines at most |
| Slide label | Shrikhand | 64px | pink |
| Lead-in above a big number (`LinkedIn scored me`) | Karla 700 | 32px | body color |
| Big number | Shrikhand | 200–300px | line-height 1 |
| Callout phrase under the big number | Shrikhand | 84px; same size as the number when it is one short word | letter-spacing 0.02em, same color as the number, `text-wrap: balance` |
| Stat callout | Shrikhand number 72–96px over a Karla 700 label 30px | — | in a row or a 2×2 grid |
| Body | Karla | 32–40px | line-height 1.3–1.4 |
| Inline lead-in ("The range:") | Karla 700 | body size | gold |
| Punchline | Shrikhand | 44–56px | letter-spacing 0.03em, `text-wrap: balance` |
| Long quote (#1 post) | Karla 700 | 64–68px | curly quote marks in Shrikhand pink |
| Tile label | Karla 700 | 18–20px | uppercase, letter-spacing 0.12–0.16em, gold |

Readability:

- Shrikhand is never set below 32px. Below 50px it gets letter-spacing 0.03–0.06em.
- Sentences longer than about six words are set in Karla, except the punchline.
- Punchlines never stack one word per line. Use `text-wrap: balance`, and an explicit line break for a beat (`First line.<br>Second beat.`).
- Display words with tight letter pairs (the "de" in Builder) get letter-spacing 0.06em.

## Layout and balance

- Order on each slide: eyebrow, slide label, one big number with its callout phrase, secondary stat callouts, one supporting sentence, punchline.
- A number and the word it counts form one callout ("120 / new connections accepted.", "5 / articles"). The sentence below continues from there.
- A big value with two parts sets one part per line ("Female." / "35 to 44.").
- Content runs from the top padding to 60–150px above the bottom decor row. A slide that ends more than about 250px above the decor is rebalanced by enlarging numbers, type, tiles and spacing, never by adding copy.
- Spacing: 8–20px inside a group, 32–52px between groups, 64px after a graphic (heart rows) or before a line that needs a visual break.
- Lists: one item per line, a gold sparkle bullet, each item in its own color.
- Summary tiles: 4px dotted gold border, 24px radius, 18–24px padding, 14px gap.
- Section divider, when one slide holds two sections: a 4px dotted gold rule across the content column, 40px above and below.

## Decor

- Folk motifs: evil-eye hearts, plain hearts, four-point sparkles, five-petal flowers (with or without stems), painted snakes, envelopes with heart seals, illustrated desk objects.
- Each slide has a small cluster at top right and a decor row along the bottom (y ≈ 1150–1350).
- Decor never touches text. Check each motif's bounding box against every text block, and move the motif, not the text.
- SVG ids are unique within a slide.

## Tone

- Cheeky, deadpan, one-line humor. One punchline per slide; Labels & Ratings may have two.
- Joke about the process or yourself, never at a company's, recruiter's or person's expense.
- Public post: job-search slides show totals only, with no company, recruiter or interviewer names.
- Every claim matches the scope of its data. When a score is one category of several, the tool names the category so the user decides how to label it. Connections are "accepted" when the export does not record who sent the invite. A withdrawal is a role walked away from, never an offer.
- The Range slide shows several sides of the person, never one archetype.
- No Spotify names, logos, fonts or copy lines.
- The user approves the copy as text before any design is applied.
