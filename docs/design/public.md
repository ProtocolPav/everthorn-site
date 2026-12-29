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
| Type | Lato only, never above 20px | Lato for text and UI; Almendra SC for wiki titles; Minecraft Ten and Seven for landing headings, Minecraft Ten for the guidelines' chapters |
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
│ A short summary of the page.         │  12px, white 75%, 1 line
│ ▣ BobBuilds          ▢ Since Mar 2025│  byline 12px · date 11px, white 65%
└──────────────────────────────────────┘
```

- Many covers have lettering of their own, so the gradient is dark up to 6rem
  from the bottom, behind the text, and gone at 12rem. It has a fixed height, so a big
  card shows more of its cover. A hairline edge keeps the dark bottom from melting into the page.
- The cover fades in. One that can't load becomes a paper cover.
- A normal page shows its author and the day it was created.
- In a list of recent updates (`showUpdated`) every card shows when it was last
  updated instead: "5 minutes ago" for a week, then the day.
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

## Wiki browser

`/wiki`, the library's reading room: the Everthorn Chronicles heading over its
warm lattice, then the pages. The parts are in `features/wiki/`.

- **The front page** is what a plain `/wiki` shows: one big Featured section with
  a bit of everything, not only what was edited last. Each card has a line above
  it that says why it's there (`lib/featured.ts`):
  - The main card is Fresh ink, the page updated last. Only this one is big, so
    it's clear where to look first.
  - Beside it: Newest page, Being built (the ongoing project updated last), Latest finished
    build and Today's story (lore, history or characters).
  - Below: Good to know (a guide), Page of the day, and From the archives (untouched
    for long).
  - The day's picks are the same for everyone and change at midnight UTC. Pages
    with a cover go first, and no page is on it twice.
  - Everything uses the normal wiki card. On phones the small ones are swiped
    sideways. "See all pages" stands right under it.
- **The ledger** (`ledger.tsx`) in the heading says how the wiki is doing, for the last
  30 days and in all. It's set like the index of an old book, with dots from the
  word to the number, instead of tiles with big figures. Views aren't in it,
  because the API counts none yet.
- **Lists are for everything else**: "All", a section, a search or a filter.
  Choosing an order or a filter on the front page goes to the list too. The Featured
  tab goes back to the front page.
- **Recently updated comes first** in a list. Cards stand under the day they were
  updated (Today, Yesterday, Earlier this week, then months, then years), so it's
  clear what the order is. A to Z and search results have no days, so they are
  one group.
- **Search is in the heading**, because it's the quickest way in. It looks in
  titles, summaries, tags and people, ignores accents and apostrophes, and
  forgives a typo when nothing else fits. Further down, the toolbar has a
  button that goes back to it.
- **The toolbar** sticks under the header, is one row, and is only for finding pages.
  It has the same parts everywhere, in the shape that fits the screen:
  - From `lg` up there is a tab per section (`category-tabs.tsx`). Only the open one says how many
    pages it has, and one without pages is dimmed.
  - Below `lg` one button says which section is open and opens all of them, with
    their counts, from the bottom (`section-picker.tsx`). Tabs would hide most
    sections behind a sideways swipe there.
  - Filter (project status and tags) opens under its button on a desktop, and from
    the bottom below `lg`. It holds the order too when there is no room for the
    order menu, which is below `xl`.
  - Below `lg` the buttons are 40px high, and on phones Filter is an icon. The front page
    has no order, so it doesn't show the menu.
- **Write a page and My Drafts** stand beside the search box, for members only
  (`member-actions.tsx`). The toolbar is the same signed in or out, and My Drafts is a section
  in it only while it's open.
- **Filters behind a button also show as chips** above the pages, so nobody
  wonders where the rest went. A tag on only one page isn't offered.
- **The view stays.** It lives in the address and is remembered for the browser
  tab (`lib/wiki-view.ts`), so Back, the header and "Back to Chronicles" all
  return to it. A link to a section or a tag shows just that, in the chosen
  order. "All pages" in the menu lists everything, without filters.
- **The warm copper of "Chronicles"** is for the headings of groups and the
  search box. Sections keep their own colours.
- **The whole wiki is loaded at once** (`wikiCatalogueQuery`) and filtered in the
  browser, because the API searches only titles and doesn't count. Cards are
  still drawn a few rows at a time.

## Wiki page header

`WikiArticleHeader`: the cover across the top, fading into the page, then:

1. Tags: category, the project's status, Locked, Draft. A project's page never
   shows Draft; its Pending status already says it.
2. The title in Almendra SC, 30 to 60px.
3. The summary, 16 to 18px, muted.
4. The byline: author (or "Led by" the lead), dates, "Edited …". From `lg` up there's a thin
   line here instead, because the column beside the text says all of it.

The cover takes a third of the screen on phones and almost half on bigger ones
(`COVER_HEIGHT`), with the site header on top of that.

## Wiki page body

`ArticleColumns`: the text, up to 680px wide, with an 18rem column beside it from `lg` up. The
column sticks under the site header. On a project's page the panel scrolls along with the text,
because it can be taller than the screen, and only the contents under it stick.

- **On this page** (`page/contents.tsx`) lists the headings from two up and marks the one being
  read. Below `lg` it's folded up above the text, unless the text has its own table of contents.
- **About this page** (`page/about-page.tsx`): the author, who edited it last, and the tags.
  Below `lg` the byline and the tags under the text say this. A project's page has the project panel instead.
- **The project panel** (`page/project-panel.tsx`), one card: a picture of the map with the
  project's pin that opens the map, the coordinates to copy, how long it has been building (or
  took) in the status colour, the lead with their character and the other projects they lead,
  who edited the page last, and its tags. No dimension, because the map shows it.
  - **Getting involved:** an ongoing project whose lead is still active asks people to offer
    them a hand. An Available one says that anyone can take the lead.
  - **Below `lg`** a strip of the map with "About this project" under it stands above the text,
    and opens the same card from the bottom.
- **Reading on** (`page/more-pages.tsx`): up to eight normal wiki cards after the page, not
  part of it: a thin line, then one row as wide as both columns that scrolls sideways (to the screen's
  edges below `lg`), with arrows for a mouse. The side column ends above it. "More guides" and so on has pages from the same section. A project's page has "Nearby
  projects": the closest ones in the same dimension, nearest first, without counting height.

## Writing a wiki page

`/wiki/new` and `/wiki/<page>?edit=true` are the same editor (`features/wiki/editor/`).
There is no form: the title, summary, section, cover and text are changed on the
page itself, in the place and size readers see them.

- **The bar** (`editor-bar.tsx`) sticks under the header, with the way back, whether the
  writing is saved, and the buttons. A new page or a draft has Save draft and Publish. A
  published page or a project's page has Details and Save changes. Cmd or Ctrl + S saves.
- **The panel** (`publish-panel.tsx`) holds what isn't on the page: the link (new pages only),
  tags and who can edit. It opens under its button from `lg` up, and from the bottom
  below that. It doesn't focus a field, so no keyboard jumps up on a phone.
- **Who can edit** is every member by default, on a project's page too. Its author (the
  project lead) and staff can limit it to themselves. A project's page says which of the two
  it is under the summary (`page-access.tsx`), because people expect it to be the project's own.
- **Sections only staff can choose** (`adminOnly`, now just Projects) stand apart at the
  bottom of the section menu, under "Only staff can choose". Members don't see them.
- **Checks** say what is done (green), what has to be done before publishing (amber) and
  what is only a tip (grey). A title, a free link and some text are needed.
- **Tags** offer the ones other pages use, the section's own first, and take over
  their spelling.
- **A cover link** has to load as an image before it's used.
- **Unsaved writing is kept in the browser** (`lib/kept-writing.ts`) and comes back the next
  time. When someone else saved the page since, the writer is asked first. Leaving
  with unsaved writing asks too, and a failed save says so and can be tried again.
- **Reading turns into writing in place.** Both use the same cover (`page/article-cover.tsx`),
  and the title, summary and text sit at the same height in both, so keep them in step. The two
  crossfade (`viewTransition`, not with reduced motion), and further down the page the same
  words stay where they were (`lib/steady-text.ts`).
- **The formatting toolbar** goes across both columns from `lg` up, because its buttons don't
  fit above the text alone.
- **The Edit page button** is dark in both themes. It floats over the text, and white is for
  what someone came to do.
- **The editor loads on demand** (`lazy-page-editor.tsx`), in the background for people who can edit. It
  only runs in the browser: the server can't load the CSS that Plate's kits bring along.

### What a page can hold

The blocks are Plate kits (`components/editor/plugins/`), combined in `wiki-plate.tsx`. The ones that
show things from Everthorn are the wiki's own (`wiki/blocks/`), with their own group in the "/" menu.
A block looks and measures the same while reading and writing.

- **A heading that comes first** has no space above it, so the text starts level with the side column.
- **Other headings** have 40, 28, 20 or 16px above them, less for a smaller heading, and only a few
  pixels below, so they belong to what follows. A heading right under a larger one sits close to it.
  The spacing is in `ui/heading-node.tsx`.
- **Tables** fill the page. Columns without a width share what's left. Dragging the right edge gives the
  table its own width, and letting go near the page's edge makes it fill the page again. On
  phones widths shrink along, down to 96px a column, and then the table scrolls sideways.
- **A toggle** folds what is indented under it, and starts closed for readers. Headings
  inside a closed one aren't in "On this page".
- **A picture** starts as a card with Upload and a link field. It can also be dropped on the text.
  A failed upload says so in that card, with Try again. Readers never see an empty card.
  It sits in the middle, fills the page, or goes left or right with the text around it
  (`editor/picture-position.ts`). On phones it always goes above the text. Tables, galleries,
  videos and columns never go beside a picture, and two pictures never share a line, so the text
  always has room. In a column a picture has no sides. Readers click a picture to see it large.
- **Beside a picture** lists, quotes and toggles keep their indent and their marks. Their indent is
  padding in a box of its own (`--indent` in `plate.css`), because a margin disappears behind the picture.
- **A gallery** puts several pictures in one grid without gaps: rows of three, with larger
  pictures first when the number doesn't divide (`tileSizes`). They crop to 4:3 and open large and
  whole in the `PictureViewer`, which single pictures use too.
- **A YouTube video** comes from the "/" menu, or from pasting its link on an empty line.
  Anywhere else a pasted link stays a link. While writing, a click selects the video instead of playing it.
- **A map** (`wiki/blocks/map-block.tsx`) is a piece of the world map that stays as the writer set it
  up: the middle, the world, the zoom, the kinds of pins and the shape. They choose it by moving the
  map itself (`map/embed/map-frame-dialog.tsx`), and can give the middle a name. Readers can't move
  or zoom it, only open the full map. It shows the same land at every width (`lib/frame-view.ts`), and
  new builds do show up in it. It loads when it's almost on the screen.
- **A page card** (`wiki/blocks/page-card-block.tsx`) shows another page small, normal or wide
  (`page-card.tsx`). Normal is the same `WikiArticleCard` as everywhere. Small and normal cards go left
  or right with the text around them, or in the middle, like pictures. A new card starts on the left,
  and a wide one goes across the page. On phones every card is as wide as the text. It's looked up each
  time, so it follows the page. When that page is gone, writers are asked for another and readers see nothing.
- **A fact box** (`wiki/blocks/fact-box-block.tsx`) has a picture, a name in Almendra and the main facts, each
  only if it's filled in. The facts have no lines between them. It sits on the right or the left with the
  text around it, and above the text on phones.
- **A callout** (`ui/callout-node.tsx`) is a card like the other blocks, with an emoji in front of its text.
- **A timeline** (`wiki/blocks/timeline-block.tsx`) has the date beside a thin line and what happened after
  it. On phones the date goes above the text.
- **Rows** are what both are made of: a label or a date, and a text (`wiki/blocks/labelled-rows.ts`). Enter
  goes from the label to the text, and from the text to a new row. Enter in an empty row leaves the
  block, and Backspace removes the row. Readers don't see rows without a text.
- **A character quote** (`wiki/blocks/character-quote-block.tsx`) has the player's head, their character
  and their name. The player is looked up each time, so it follows their profile. Without a player
  readers only see the words.
- **Before and after** (`wiki/blocks/before-after-block.tsx`) lays two pictures of one place on top of each
  other, with a line to drag. The arrow keys move it too.
- **2 or 3 columns** go under each other on phones. Their dashed frames only show while writing.
- **An empty block** (`AddBlockCard`) looks the same for every kind: what it needs, one or two
  ways to add it, and a cross to remove it. Readers don't see it.
- **A hint** (`hint` on a paragraph, `data-hint` elsewhere) says what belongs in an empty place. Only
  writers see it, and it goes away with the first letter.

### Starting a page

A page without any text offers a few layouts under its first line (`starter-pages.tsx`):
Character, Place and Guide, or only Project on a project's page. A layout is headings, hints
that ask a question, and blocks that fit (`lib/starters.ts`). It never holds made-up text. Choosing one
puts a new page in the section it belongs to, and undo takes the layout away again. Headings alone
don't count as text to publish, and the Publish panel mentions the ones with nothing under them.

### Moving blocks

One handle follows the mouse in the margin beside the text (`ui/block-handle.tsx`). Drag it to
move a block, or click it for Move up, Move down, Duplicate and Delete. A toggle takes what's in it
along. Without a mouse the same menu is in the toolbar, and with the keyboard it's
Alt + Shift + ↑ or ↓. Blocks have no controls of their own around them, so they keep their
size while writing. Readers never see the handle.

A picture or a page card can be dragged by itself, without the handle. Where it's dropped sets its side too: near the
left or right edge of the text it goes there with the text around it, and in between it goes in the
middle (`editor/beside-text.ts`). An outline shows where it lands and how big, and a line does for
everything else (`editor/drop-place.ts`). A fact box goes left or right the same way. Escape cancels.

A picture beside the text comes right before that text. Nothing can be dropped in between, and text
that moves past other text goes past its picture too, so a picture never ends up beside the
wrong paragraph by accident. Enter on a picture starts a new paragraph after it.

## Site header

`components/layout/header/`: one glass bar that is its own menu, like the
map's control bar. It floats over the top of the page and docks against the
screen's edge once the page is scrolled. The map and the admin have their own
bars and don't show it.

- **The glass** matches Safari's toolbar in dark mode, so the docked bar reads
  as part of the browser: a 6px blur, 110% saturation and `--navbar-glass` at
  83%. The values were measured, so change them together.
- **Icons** are Phosphor: outlined, and filled on hover and for the current
  page. Labels are in Lato. Minecraft items and fonts belong to the map.
- **Pages** are listed once, in `config/navigation.ts`, for both the bar and
  the phone menu.
- **One highlight** glides between the links and rests on the current page.
- **The rainbow** (`RainbowLink`, shared with the footer) is only on "Join
  Everthorn", which visitors see and members don't. Everything else on the
  right stays quiet grey.
- **A live event** puts a green dot on Events, and its name in the phone menu.

### Menus on wide screens

Wiki and Events grow the bar downwards (`ExpandingPanel` with
`useExpandingBar`, both shared with the map). Moving from one to the other
slides the content in from that side.

| With | Opens the menu | Goes to the page |
|---|---|---|
| A mouse | Rest on the link, or click the arrow to keep it open | Click the name |
| A finger | First tap on the name | Second tap |
| The keyboard | Enter on the arrow; focus moves into the menu | Enter on the name |

Esc closes it and gives focus back to the arrow. Tabbing past the last link
closes it too.

### Phone menu

Below 768px the bar grows into a full-screen menu.

- Rows are 58px tall with 22px text; nothing is under 44px.
- **A row does one thing.** Tapping Wiki anywhere unfolds its links under it;
  "All pages" comes first and leads to the wiki itself. It starts unfolded on
  wiki pages.
- Join, YouTube and Feed Thorny stay at the bottom, near the thumb.
- The page behind can't be scrolled or focused while the menu is open
  (`useCoverPage`).

### Making room for it

The header takes up `--navbar-space` at the top of a page. A page that opens
with a cover adds `under-navbar`, so the cover runs up behind the glass, and
makes the cover that much taller. Toolbars that stick under the docked header
use `top-(--navbar-height)`.

## Site footer

`components/layout/footer/`: the ways on, in front of an overgrown pixel
garden. Every page with the site header ends with it.

- **One invitation, one rainbow button.** Visitors are invited to join;
  members are asked to feed Thorny on Ko-fi. Until it is known who is looking,
  the visitor's version shows.
- **Links** are big (19px, 42px tall, 46px on phones). Their filled Phosphor
  icon slides in on hover and focus, and is always there on touch screens.
- **"Everthorn" is one word.** Never break it over two lines, in artwork
  either.

### The garden

The whole footer is one small picture (`garden-scene.ts`), 2 to 3.5 screen
pixels per pixel. `garden-plan.ts` decides what grows where, the same way on
every visit.

- **It never covers words.** Vines grow around everything with
  `data-keep-clear`: `"text"` for the words themselves, `"box"` for a whole
  element. Add it to anything new in the footer.
- **Heights are fixed** (`VINE_HEIGHT`), never a share of the footer. A narrow
  footer is taller, and its flowers should still stay low.
- **Wide screens get more open space, not more flowers.** The thicket at each
  side stops growing at `THICKET`.
- Flowers open near the pointer, vines bend as it brushes past, and a click or
  tap between the links shakes petals loose. Petals only fall by themselves
  below the text.

### Thorny

Our mascot, in pixel art (`thorny-sprite.ts`, with the movement in
`thorny-moves.ts`). For members they are hungry, and eat when someone reaches
for them or for the button. For visitors they are already happy.

- Everything moves in **whole pixels, about 20 frames a second**. Smoother
  movement stops looking like pixel art.
- On touch screens they get a treat every few seconds, because there is no
  hover.

Both drawings stop while they are out of sight. With reduced motion the garden
is fully grown and still, and Thorny stands there happy.

## Guidelines page

`features/guidelines/`, for people who are new to Everthorn. It says how
to get in, how to behave, how the world works and what there is to do. People
scan it, so it stays short.

- **Two or three short sentences per topic:** the rule first, then why or how. Make
  the words that matter bold. Nothing is folded away, so it can be searched
  with the browser and linked to.
- **Six things come first:** griefing, killing, arguments, projects, roads and
  farms, each leading to its topic.
- **A chapter is one panel** (`Chapter`): a header in the chapter's colour, and a
  row for every topic (`Topic`) with its icon, its name and its text. On phones
  the text goes below the name.
- **A chapter splits in parts** (`TopicGroup`) when its topics apply in different
  places, like "In game" and "Discord and chat", or are for different people, like
  "Build together" and "Start your own". Each part starts with a line in the
  chapter's colour that carries its name and a small slot that shows what it's about
  (a grass block, the Discord logo). Only when people need to know.
- **Projects put building together first**, before starting your own.
- **Colours:** every chapter has its own (`--tone`, set in
  `config/chapters.ts`). Red and green are kept for don't (`No`, `kind="no"`) and
  do (`Verdict`).
- **Icons:** duotone Phosphor for chapters and topics. Items from the game, in an
  inventory slot (`ItemSlot`), for the six things, the banned farms, the kinds
  of quests, and what people can do on a project or pay with. Their
  pictures are in `public/guidelines/items/`, because the full texture package
  is 2MB.
- **Warnings** have one icon and colour per level, the same in its own row and in
  the slots that show how many add up to a punishment.
- **Kinds of events** are four slanted pictures in the Events row
  (`EventStrip`), from past events and without their logos. They name no event or
  year, so they stay true. The event that's on or coming up is named in the text.
- **World borders** come from the API. When it can't be reached, they show a
  question mark, so it's clear that there are borders.
- **Every chapter and topic has its own link** (`/guidelines#farms`), copied
  with the button next to its title, so a rule can be sent to someone. Don't
  change those ids.
- **Things to type** (commands, the gamertag, the address) are a `CopyChip`:
  a click anywhere on it copies.
- **Steps** (`Steps`) have a number in the pixel font instead of an icon, and a
  line that joins them. Only for things that happen in that order.

### The road

The table of contents is a dirt path with a turn-off to every chapter, because
every project on Everthorn connects to a road. The reader's own Minecraft head
(Steve for visitors) walks down it while they scroll, and the road gets built
up to where they are. `lib/road-plan.ts` plans it, the same on every visit.
It's 16px wide, with a small tuft of grass now and then: more grass, or a wider
road, pulls the eye away from the text. Its dirt is short strokes in three close
browns; random single pixels made it look fake.

Below 1024px there's no room beside the text, so one bar under the header names
the chapter. The road is a 3px line along its bottom edge there, and the bar
grows into the winding road with its turn-offs, thinner (9px) than on desktop. The page fades out just below the bar.

A new chapter goes in `config/chapters.ts` and gets a file in `chapters/`; the
road makes room for it.

### The guidelines, explained

`/guidelines/explained` shows [`docs/guidelines.md`](../guidelines.md): the same
rules with the reasons behind them, for members, staff and AI agents alike. The
text lives only in that file. The page is for reading, so it has one column of
text and no panels, slots or road, and takes its chapters' icons and colours from
the Guidelines.

- A `##` is a chapter and needs the name of a chapter in `config/chapters.ts`; a
  `###` is a topic. Their links come from their titles.
- It can show paragraphs, bold, links, lists (also numbered), quotes and commands (as code). A
  test fails on anything else.
- When a rule changes, change both: the rule on the Guidelines page, the
  reasoning in `docs/guidelines.md`.

### How the guidelines talk

- **Friendly, a bit cheeky.** "Too long, didn't read? We get it."
- **Firm where it's a must.** "Must have a road", not "has a road".
- **Say why**, in a few words. People follow a rule sooner when they get it.
- **Don't make the community sound worse than it is.** "Not everyone will agree
  with you" made it sound like a place full of arguments, so the text about big
  topics asks for kindness instead.
- **Don't forbid what nobody asked about.** "You can still build close to
  others" only made people wonder why they couldn't.
- **Nothing tied to a year**, so it stays true.

## Motion

Smooth motion makes the public site feel responsive and dependable, so every
control a visitor uses answers with it. Things grow, fold, press and settle;
they don't blink in and out.

- **Animate transform and opacity** by default. They stay smooth everywhere.
- **Animate size when growing is the point:** a control that expands in place,
  like the map's control bar or the site header, animates its height. Do it for one element at a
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
