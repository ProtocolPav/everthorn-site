# Public design language

The concrete rules for the public site: landing, wiki, events, map and
guidelines. [brand.md](brand.md) sets the direction (bold, cinematic,
communal); this file turns it into decisions, the way [admin.md](admin.md)
does for the dashboard.

It covers the wiki, the first public area redesigned alongside the admin
(cards, page headers and project pages), and the landing page. Add to it as other pages are
redesigned, and when something here and the code disagree, fix one of them.

## Admin and public: share identity, not mood

The admin is built to get work done; the public site is built to draw people
in. They look different on purpose. What they share is how a **thing** is
shown, so a player, a project or a status looks the same wherever someone
meets it.

### Shared with the admin

| Thing | Component | Rule |
|---|---|---|
| A player, in game | `PlayerHead` (`components/admin/player-head.tsx`) | Their Minecraft head, Steve while it loads or when there is none, the red ring for patrons |
| A project's status | `ProjectStatusTag`, wrapped by `StatusTag` | The same words (Pending, Ongoing, Completed, Available) and the colours of the map's project pins |
| A tag | `Tag` (`components/admin/tag.tsx`) | 20px high, `rounded-sm`, 12px sentence-case text, an optional icon; the colour changes per surface (see Tags) |
| Coordinates | `formatCoordinates`, `CopyButton` | Source Code Pro, tabular numbers, with a copy button |
| A dimension | `dimensionLabel` (`lib/dimensions.ts`) | "Overworld", "Nether", "The End" |

A component built for the admin can be used on the public site when it shows
one of these things. Its look changes only through props or a wrapper, never by
forking it.

### Different from the admin

| | Admin | Public |
|---|---|---|
| Colour | Only for data and status; everything else grey | Also for identity and discovery: categories have colours, covers are full colour |
| Mood | Dense, grey surfaces, no hero images | Cinematic: cover images, room to breathe, display type |
| Type | Lato only, never above 20px | Lato for text and UI; Almendra SC for wiki titles; Minecraft Ten and Seven for landing headings |
| Theme | Dark only | Dark first, light ready. Surfaces over cover images stay dark in both. The site is forced dark for now (`forcedTheme` in `__root.tsx`), so give every colour its light value too |
| People | Minecraft heads everywhere | Depends on the role the person plays (see People) |
| Tag tint | 10% background, `-500` text | 15% background, `-700` text in light mode, `-300` in dark (see Tags) |

## People

Show a person the way they appear in the role they play on that page.

| Role | Avatar | Name | Component |
|---|---|---|---|
| In game: project lead, a player on the map or leaderboard | Minecraft head | Whitelist name, else gamertag | `ProjectLead`, `PlayerHead` |
| Writing: wiki author, "Page created by" | Discord avatar | Discord username | `WikiAuthor` |

- Discord avatars come from the site's own sign-in records (`better_auth.user.image`),
  read by `getDiscordAvatar`. Someone who has never signed in shows their
  initials on the muted grey.
- On a project page the lead is the person shown. The author appears only as
  "Page created by …" when they are someone else.

| Where | Avatar | Name |
|---|---|---|
| Card byline | 20px | 12px, 400, white at 85% |
| Page header byline | 24px | 12px, 400, foreground at 80% |

Never 500 or 600 weights: Lato has none, and the browser fakes them.

## Tags

The admin's `Tag` shape, in public colours.

- **Sentence case.** "Projects", not "PROJECTS".
- **The public tint:** the colour at 15% behind `-700` text in light mode and
  `-300` text in dark mode. The admin's 10% / `-500` is too faint over images
  and too dark on a light page.
- **Over a cover image**, a tag sits on a plate of the row grey (`bg-row`) so
  its tint keeps its contrast whatever the image is. The tags of a card are
  forced dark (`className="dark"` on their row), because the card's cover is
  dark in both themes.
- **Category tags** carry the category's icon and colour, set in
  `wiki-options.ts` (`tint`), so readers can scan the wiki by kind:

  | Category | Colour |
  |---|---|
  | Lore | Amber |
  | History | Blue |
  | Characters | Rose |
  | Locations | Cyan |
  | Projects | Emerald |
  | Guides | Violet |
  | My drafts | Yellow |

- **Status tags** use the admin's project colours. No category colour is
  reused by a project status that appears next to it: Projects is emerald, and
  no status is green.
- On a card, category and status share one row at the top: category on the
  left, status on the right, tops aligned.

## Wiki card

`WikiArticleCard`, 4:3, the cover filling the card with a dark gradient from the
bottom for the text.

```
┌──────────────────────────────────────┐
│ [▦ Projects]                [Ongoing]│  tags, 12px from the edges
│                                      │
│                cover                 │
│                                      │
│ Spawn Village                        │  Almendra SC 20px, up to 2 lines
│ A short summary of the page.         │  12px, white 70%, 1 line
│ ▣ BobBuilds          ▢ Since Mar 2025│  byline 12px · date 11px, white 55%
└──────────────────────────────────────┘
```

- A normal page shows its author and the day it was created.
- A project's page shows the status tag, the lead, and one date: "Since Mar
  2025" while ongoing, "Started …" when available, "Completed Jun 2026" once
  done, "Applied Dec 2026" while pending.
- The card is the one way to show a wiki page or a project as a tile: the wiki
  grid and the map popup both use it.
  `WikiArticleCardBySlug` loads one by its slug.
- The map popup shows it 288px wide (`w-72`): big enough to read, small enough
  to leave the map visible.

## Wiki page header

`WikiArticleHeader`: the cover across the top, fading into the page, then:

1. Tags: category, the project's status, Locked, Draft. A project's page never
   shows Draft; its Pending status already says it.
2. The title in Almendra SC, 30 to 60px.
3. The summary, 16 to 18px, muted.
4. The byline: author (or "Led by" the lead), dates, "Edited …".
5. On a project's page, `ProjectDetails`: coordinates to copy, dimension, and
   "Show on map" for the Overworld.

## Landing page

One idea carries the page: **a day in Everthorn**. A small block town floats
behind the text, and scrolling moves the camera through it from dawn to night.
Then come the real things (builds, the map, postcards, how to join), and at
sunrise a house builds itself on an empty plot for the visitor. All of it lives
in `features/landing-page`.

| Part | Where | Rule |
|---|---|---|
| The town | `town/town.tsx`, `lib/town-*.ts` | Its own small WebGL2 renderer, planned in a worker and loaded after the text. It stops when it is off screen |
| Camera stops | `config/town-shots.ts` | One per `data-shot` section, framed twice: `wide` beside the text, `tall` above it |
| The name | `town/wordmark.tsx` | "Everthorn" is one word, on one line, at every width. Never break it to make it bigger |
| Text over the town | `TooltipPanel`, `Chapter` | An item tooltip: dark, square, purple edge. Text never sits on the town without one, except in the hero, which has its own dark backing |
| Buttons | `BlockButton` | A block that sinks when pressed. `tone="pastel"` is for the one main action of a screen |
| Surfaces | `config/materials.ts`, `BlockEdge` | Darkened dirt and planks behind the sections about real people, joined by stepped edges |

- Use the `wide:` variant (in `globals.css`) for anything that depends on
  whether the text sits beside the town or under it. It matches the camera's
  own switch. Keep `md:` for type sizes.
- `short:` is for screens that are wide but not tall, like a phone on its side
  or a small side panel. Text and buttons shrink so a whole panel still fits.
- Blocks, faces and dogs are drawn by us. After changing
  `config/town-tiles.ts` or `scripts/tiles/`, run `bun run build:town-tiles`.
- Without WebGL2 the page keeps its sky, name, text and buttons. With reduced
  motion the camera cuts between stops and the house is empty or finished. Use
  `useReducedMotion` from `src/hooks`, not the one in `motion/react`: that one
  leaves the server's starting styles on the page.
- Copy is friendly and a little dry, and only says what is true of the server.
  Member counts and minimum ages stay out: they go stale.

## Performance

Public pages put many images in motion (scrolling grids, the landing page),
so anything repeated has to be cheap to composite.

- No `mix-blend-mode` and no `backdrop-filter` on anything that repeats. A 4%
  soft-light grain over each wiki cover took a grid of cards from 60fps to
  about 10fps while scrolling.
- Images below the fold load lazily.
- Generated covers are drawn once per page and reused, never once per card on
  screen.

### The paper cover

Pages without a cover image get a grainy mesh gradient whose colours and shape
come from the page's slug and category (`WikiPaperMesh`).

- **Cards, the marquee and map popups** show it as an image. A Web Worker draws
  it at 320×240 with a JavaScript copy of the paper shader
  (`features/wiki/lib/paper-cover.ts`), once per page; every card showing that
  page reuses the image. The grain is one CSS pixel wide, like the shader at 1x.
- **The page header and the editor preview** use the live WebGL shader. There
  is only ever one, and it draws the same picture at full resolution.
- While a cover is being drawn, the card shows a plain gradient in the same
  colours.
