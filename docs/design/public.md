# Public design language

The concrete rules for the public site: landing, wiki, events, map and
guidelines. [brand.md](brand.md) sets the direction (bold, cinematic,
communal); this file turns it into decisions, the way [admin.md](admin.md)
does for the dashboard.

It starts with the wiki, the first public area redesigned alongside the admin
(cards, page headers and project pages). Add to it as other pages are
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
  grid, the landing page marquee and the map popup all use it.
  `WikiArticleCardBySlug` loads one by its slug.
- A landmark, shop or farm on the map has no wiki page yet, so for now it uses a
  temporary copy of this card (`PinCard`): its kind, up to 4 lines of
  description and coordinates to copy, and no link.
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

## Map sky

Clouds, weather and the world border on the live map set the mood, but the map
stays a tool first.

- **Never over a pin.** The sky lies between the ground and everything a
  visitor can click or read.
- **Out of the way up close.** Clouds are part of the view from afar. They fade
  while zooming in, as whole clouds, and are gone where one block is a pixel.
  Only rain and the darker light of bad weather are left. One switch, in the
  layers panel, turns off the sky and the time of day.
- **It runs by itself.** Visitors pick no time, weather or effects: they see the
  world as it is right now. Staff try everything out in the Sky mode of the
  [Map Editor](admin.md#map).
- **Weather follows the land.** Rain turns to snow where the land is white, and
  deserts, savannas and mesas stay dry. Drops make rings on water. The map tiles
  tell which is which (`bun run sync:climate`, also part of every production
  build).
- **Weather is part of the land,** not a layer over it. Flakes sink onto a spot
  and melt there. No tints, bands or streaks that slide over the map.
- **The time flows.** Any time of day has its own light, and the map never jumps
  from one to another.
- **Towns glow like in the game.** Each town has one warm glow, bright in its
  busy middle and dark at its edge. Up close it falls off in steps, in diamonds
  that follow the world's blocks, like Minecraft's own light. Never add single
  lamps on top: glow and points together are too much.
- **Smooth before pretty.** The sky is drawn less sharp on a machine that can't
  keep up, and not at all where nothing of it can be seen. The ground is only
  drawn again when it changes, not for every step of a player.
- **Rain falls everywhere,** like in the game. From afar the heavy part hangs
  below the clouds, so the land between them stays easy to read.
- **Storms come in fronts:** a few huge clouds, light at the edge and nearly black
  in the middle, with open land between them. The dark, the heavy rain and the
  lightning stay under them.
- **Each day has its own clouds:** clear, a few, or many. They come from the day's
  number in the game's time, so everybody sees the same sky. The moon has its
  real phase, and a full one makes the night brighter.
- **Clouds make way.** A mouse blows them away and leaves a wake that closes. A
  finger covers what it points at, so on touch the gap is wider and stays open
  for a moment after letting go, and most clouds lift while the map moves.
- **Made of blocks,** shaded like a Minecraft map: 12 blocks wide, larger when
  zoomed out so they never turn into noise.
- **Each world ends in its own material:** clouds in the Overworld, dark rock
  underground, smoke with embers in the Nether, the void in the End. Only the
  Overworld has weather.
- **The border is the real one.** Its size comes from the API, and is 2000 blocks
  when the API gives none. The map can't be moved past it.
- **Special effects are part of the world.** They fall onto the land, light it up
  or hide in it, and never slide over the screen like a layer. One at a time is
  enough: nature is small and common, special evenings are rare.
- **Everything has its place and size in the world.** Effects are measured in
  blocks, so zooming never moves them off their spot. Creatures are larger than
  life, and fade when they'd be too small to see. Rain, flakes, petals and
  sparks keep their place too, and finer ones take over closer up.
- **What draws attention is short.** Parrots, the disco and the cat last about
  five minutes of a day or night. Calm effects, like meteors and fog, may stay.
- **Rare means rare in real days.** Moods like an aurora come a few times a day,
  special evenings twice a week for an hour. Everybody sees the same one.
- **Seasons are subtle:** other lights in the towns and a few small touches. The
  show is only on the day itself.
- **A blood moon and an eclipse change everything:** nobody should have to be told
  that something is going on. They change the game too, so only the server
  decides when they come.
- **Effects cost nothing while they're away.** Each one is a piece of the sky's
  shader (`core/effects/`) that's only part of it while it can be seen.
- **Lightning is gentle:** one soft flash that dies down, at least 3 seconds
  apart. With `prefers-reduced-motion` the sky stands still, without rain or
  lightning, and shows only the effects that need no motion.

## Motion

Smooth motion makes the public site feel responsive and dependable, so every
control a visitor uses answers with it. Things grow, fold, press and settle;
they don't blink in and out.

- **Animate transform and opacity** by default. They stay smooth everywhere.
- **Animate size when growing is the point:** a control that expands in place,
  like the map's control bar, animates its height. Do it for one element at a
  time, on something that floats over the page (so nothing else has to move),
  and never on anything that repeats, like cards or rows.
- **Open softly, close decisively.** Opening takes 200 to 300ms and eases out
  (`cubic-bezier(0.16, 1, 0.3, 1)`). Closing takes about 150ms, fades the
  content first and doesn't slow down at the end, so no strip of it is left
  hanging.
- **Answer every press** with a small change: a button scales to 95%, an icon
  grows slightly on hover.
- **Load images in with a fade**, never with a pop.
- Respect `prefers-reduced-motion`: the same change happens, without the
  movement.

## Performance

Public pages put many images in motion (scrolling grids, the landing marquee),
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
