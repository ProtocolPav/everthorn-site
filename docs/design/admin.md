# Admin design language

The rules every admin dashboard screen follows. The admin is dark only and
inspired by Vercel: grey surfaces, no borders, colour only where it carries
meaning.

The current admin home page (`src/routes/admin/index.tsx`) is where this
language comes from. When something here and the code disagree, fix one of
them; don't add a third way.

- Reference screens: [`screens/`](screens/README.md)
- Reference components: [`components/`](components/README.md)
- The quest editor (`src/routes/admin/quests.editor.$id.tsx`) has its own
  design and is **not** restyled.

## Principles

1. **Grey does the layout, colour does the meaning.** Page, card and row are
   three greys. Colour appears only on small things: tags, chips, tiles,
   chart marks, indicators.
2. **Cards hold rows.** Every list is rows inside a card. No borders around
   cards or rows; the step in grey separates them.
3. **One way to show a thing.** A player is always the same head and name, a
   status is always the same tag, a section switch is always info tabs.
4. **Say what needs doing.** When something needs staff attention, show it in
   place with the fix next to it ("Ends in 2 days, nobody has finished ·
   Extend 7 days"), not on a separate page.
5. **Design ahead of the API, honestly.** Parts that wait on the API are shown
   with a Coming soon tag or banner and sample data, and listed in
   [`docs/api/nexuscore-requests.md`](../api/nexuscore-requests.md).

## Surfaces

| Surface | Hex | Class | Use |
|---|---|---|---|
| Page | `#040404` | `bg-background` | Everything sits on it |
| Card | `#090909` | `bg-card` | The only container. No border, no shadow |
| Row | `#101010` | `bg-row` | An item inside a card |
| Live row | `#181818` | `bg-row-live` | A row that is live, online or selected |
| Track | `#2b2b2b` | `bg-track` | The empty part of a progress bar or timeline, on either row grey |
| Muted | `#1b1b1b` | `bg-muted` | Active nav item, pill tab track, icon tiles |
| Hairline | `#1a1a1a` | `border-border` | Top bar, sidebar edge, popovers, tooltips only |
| Popover | `#101010` | `bg-popover` | Menus, popovers, the dialog body |

All greys are pure neutral (no hue). The lift from page to card is only a few
steps of grey, and that is the whole effect: cards read as separate without
a line.

## Shape and spacing

| Radius | Class | Use |
|---|---|---|
| 14px | `rounded-xl` | Cards and rows |
| 10px | `rounded-lg` | Player heads, icon tiles, stat chips, pill tab track |
| 8px | `rounded-md` | Buttons, inputs, nav items, menu items |
| 6px | `rounded-sm` | Tags and badges |

| Space | Class | Use |
|---|---|---|
| 8px | `gap-2`, `p-2` | Between cards, between rows, card padding |
| 12px | `gap-3`, `px-3` | Inside a row: head to text; row padding |
| 24px | `p-6` | Page padding under the top bar |

Everything is on an 8px rhythm. Rows use the same 14px radius as the card
they sit in, so a card full of rows reads as one block.

## Type

One family: **Lato**, at two weights only.

| Role | Size / weight |
|---|---|
| Page greeting or heading | 20 / 700 |
| Card title | 16 / 700 |
| Card description | 14 / 400, muted |
| Row name | 14 / 400 |
| Row meta | 12 / 400, muted |
| Chip label | 10 / 700, uppercase, 0.1em tracking |
| Chip value | 24 / 700, tabular numbers |
| Chart axis | 11 / 400, muted |

- Body text is 400; muted colour, not a thinner weight, makes secondary text
  quieter. Titles and numbers are 700. Never 300 (too thin on dark), 500 or
  600 (Lato has none; the browser fakes them).
- **Source Code Pro** only for coordinates, IDs, versions and template
  placeholders.
- Numbers that update or line up use `tabular-nums`.
- No 30px+ headings and no hero banners. The greeting is the biggest text.

## Colour

Colour is for data and status. The interface chrome stays grey.

**The tint recipe:** background is the colour at 10%, text and icon are the
colour at full strength (`bg-sky-500/10 text-sky-500`). One colour per
element.

| Colour | Class | Means |
|---|---|---|
| Green | `green-500` | Online, live, up, finished, approve |
| Red | `red-500` | Down, failed, died, destructive actions |
| Amber | `amber-500` | Waiting on staff: pending, needs attention, a problem with a fix |
| Sky | `sky-500` | Playing, current step, edited, hover/selected on the map |
| Violet | `violet-400` | Story quests, Coming soon, quest and script events |
| Pink | `pink-500` | Daily quests, events, the Server chip |
| Yellow | `yellow-500` | Weekly quests, playtime |
| Grey | `muted` | Minor quests, Declined, not started, dropped, neutral tags |

Quest types: Story violet · Weekly yellow · Side sky · Minor grey · Daily pink.
Project status uses the colours of the map's project pins, so a project looks
the same on the map and in the dashboard: Ongoing `project-ongoing` (pink,
#F04F78) · Completed `project-completed` (orange, #E6904E) · Available
`project-available` (blue, #4D9BE6). These three mean nothing else. Pending
stays amber (waiting on you) and Declined grey.

Charts: Daily is a blue area (`chart-1`), Weekly purple (`chart-4`), Monthly
green bars (`chart-2`), predicted values amber and hatched (`chart-3`).
Dashed horizontal grid lines, axis on the right, no vertical grid lines.

### Patrons

A patron gets a **ring in Minecraft's &c red (`#FF5555`, `ring-patron`)
around their head, at every size, and nothing else**. No Patron tag, no
coloured name, no tinted row. The ring sits outside the head, so patron rows
are the same height as everyone else's.

## Layout

- **Shell:** shadcn `Sidebar` (232px, `collapsible="icon"`, a sheet on
  phones) on the left; top bar 56px with the page title (or breadcrumb) on
  the left and at most a few actions on the right; content padded `p-6`
  with `gap-2` between cards. Built in `components/layout/admin-sidebar/`.
- **Sidebar groups:** Overview · Community (Players, Projects, Events) ·
  Quests (Quests, Daily quests) · World & server (Map & pins, Activity log,
  Geode panel) · Team (Guidelines), in a scroll area, then Links (closed by
  default) pinned under it. The logo row is the collapse button, so the
  toggle never moves; on phones a trigger sits in the top bar. The list lives in
  `config/admin-navigation.ts`. Amber counts mark work waiting on staff
  (pending projects, quests needing attention); a green or red dot shows
  whether the server is up. Counts come from `useAdminNavBadges`.
- **Account row:** your Discord picture, Discord name and role, and nothing
  else (the one place that shows a Discord picture: it is you, not a player). It is
  a link back to the public site, the way out of the dashboard; signing out
  happens there. No menu.
- **Grids:** cards sit in CSS grid columns (`2fr 1fr`, three equal columns,
  and so on), 8px apart. A right-hand column holds reference material that
  stays visible whichever tab is open (Quest details, Right now, a pins list).

## Building blocks

The shared parts live in `src/components/admin/`, are drawn in
[`components/`](components/README.md) and run live on the `/admin/design`
page. Always use them instead of rebuilding. Status is tracked in that
README. Each one is a thin wrapper around a shadcn component (`src/components/ui/`)
restyled with classes, so behaviour and accessibility come from shadcn.

- **Card header:** title (with an optional trend badge), one line of
  description that says the range or scope, and at most one action on the
  right (range tabs or "View all").
- **Player head:** the Minecraft head, by player, at 24, 32, 40, 56 or 72px.
  Green dot when online, patron ring when a patron. Never initials or a
  Discord picture.
- **Player row:** head, whitelist name, @gamertag under it, a value on the
  right with meta under it. Lighter when online.
- **Stat chip:** the home page's server chip: tinted tile with a caps label,
  a big number, one line under it, an icon, and optionally a recharts trend
  behind it.
- **Item row:** icon tile or date tile, title, meta, value or tag on the
  right. Used for quests, events, projects, sessions and feed items.
- **Tag:** the tint recipe at 20px high.
- **Pill tabs:** shadcn `Tabs` (`TabsList` and `TabsTrigger`) as they are:
  a grey track with the selected pill raised. For switching how something is
  shown: a chart's range (Week / Month), grid or list. Never for filtering a
  list; statuses are a Status pill on the filter bar.
- **Info tabs:** see below.
- **Filter bar:** see below.
- **Progress:** thin bars; objectives as one segment per objective.
- **Live feed row, session divider, Live tag.**
- **Map parts:** the public map's own, see [Map](#map).
- **Dialogs and toasts:** one confirm dialog and one toast pattern.
- **Coming soon:** a violet tag and a violet banner.

## Patterns

### Info tabs, filters and pill tabs

- **Info tabs** split a page into 2–4 **stages of work**: what is waiting on
  you, the main list, the archive. Each tab has an icon, a label, a count, a
  one-line summary and an indicator (line, segments, bar, stacked bar or
  spark). The tabs sit on the page; the selected tab is the card's grey and
  joins the top of the card it opens.
- **The filter bar** narrows things down inside one tab: statuses, types,
  owners. A status is a Status pill with a count next to each option.
- **Pill tabs** only switch a view or a range; they never filter.
- Never make a status a tab. Projects is *Applications · Projects · Declined*,
  with Ongoing, Available and Completed in the Status pill inside Projects.
- If info tabs show a count, don't repeat it in stat chips above them.

### Lists and tables

- Lists are rows in a card, `gap-1.5` to `gap-2` apart.
- Tables are the same rows laid out with CSS grid columns, under a row of
  small muted column labels. No table borders, no zebra stripes.
- Group long lists under small muted headings (by day, by month, In view /
  Elsewhere).
- End a list with "Showing 8 of 92" on the left and **Load more** on the
  right, or load as you scroll.

### Details

- Open a thing in a **centred dialog** that uses the card surface
  (project dialog).
- Open a person within a list in a **side panel** from the right, with
  previous/next buttons (quest player panel).
- A full page only for things with several sections of their own
  (player profile, single quest).

### Problems and fixes

Show a problem where it happens, as a small amber (or red) note with the fix
as a button beside it: "No rewards set · Add rewards", "Same template as
Thursday · Reroll", "No description · shows blank on the public map".

### Destructive actions

One confirm dialog: red icon, a title that names the thing ("Delete Lantern
Road?"), a short list of what happens, and "type the name to confirm" for
things with history. Afterwards a toast with **Undo** (Sonner).

### Coming soon

When a feature waits on the API, design it anyway: a violet **Coming soon**
tag on its tab, button or menu item, and a violet banner at the top of the
section with a "Feature request" link. Sample data below the banner is
labelled as sample. Add the request to `docs/api/nexuscore-requests.md`.

### Live data

A green dot and **Live** tag for data that updates by itself, with a Pause
button. New rows arrive lighter with a small green dot. Times are relative
("4m", "2 days ago") in feeds and absolute ("14:03:21") in logs.

### Map

Every map in the admin is the public map, with the same markers, control bar
and cards. Don't draw a second look for it.

- **One base, extensions per map:** `BaseMap` shows the world. What else a map
  can do is a `MapExtension` (`map/core/base-map-context.ts`): layers and
  tools, panels, places to search, and what a click does. Each map lists the
  ones it wants. The public map lists the quests, the Map Editor its tools. A
  new map adds an extension, not a new map.
- **Where things go:** the control bar, top left, is for looking around and is
  the same on every map. Extensions put their main tools in the `dock`, top
  middle, and small extras in the `corner`, top right. Never in the control bar.
  All of them are one row of `h-9` buttons, so they line up. Where the map is
  narrow, the dock moves under the control bar.
- **A map in a card:** `EmbeddedMap` (`map/embed/`) is the same map as a picture in
  a page. It has zoom buttons and nothing else to operate: no control bar, dragging,
  scrolling or clicking, so the page scrolls as if it were an image. Build one
  component per use on top of it, like `PlayerMap` and `ProjectMap`, with what it shows as an
  extension. Pointing at a row in a list next to it lights up its marker. Link to
  the full map for looking around. What the Map Editor can move, like a project, has
  "Edit on map" instead, which opens the editor there in Move mode.
- **Picking a location:** `LocationMapPicker` (`map/picker/`) opens the full map in
  a dialog, from the Map button in a `CoordinateInput`. One click places an area
  and the next sets its size, which follows the mouse in between; a click on a
  pin takes its exact coordinates. Later, drag the middle or the edge, or type the numbers in the dock. The form's other
  spots show in quest gold, and the one being edited has a white outline. Don't
  build another picker: both this and the quest map are `SpotMap` with a different
  list of spots.
- **Quest map:** `QuestMapButton` (`quests/editor/map/`) opens every spot of a quest
  at once, each with the number of its objective. The panel on the left does one
  step at a time: the list of objectives, then one spot with all its fields, or
  what to add and where. A back arrow returns to the list, and so does a click on
  empty land: only a drag, typing or "Click to move" moves a spot. The dock only
  has Cancel and Done. It uses the words of the form (Locate, Require Location,
  Waypoint), from the same config.
  The form only changes on Done; Cancel drops everything. It has undo and redo.
- **Results on a map:** `ActivityMap` (`map/activity/`) is the Activity log's Map
  view. It takes the place of the list, so it can be dragged and zoomed. Each block
  where something happened is a square (grey, red for deaths, violet for script
  events, blue when picked), and a click lists what's around it in a
  `MapSidePanel`. Two clicks draw the area to filter by, and its sides can be
  dragged. An area belongs to the dimension it was drawn in.
- **Map Editor:** the modes (Pan, Move, Add, Regions, Remove) are in the dock.
  Under them is a panel for the current mode only, with its choices and one
  line that says what to do; Pan has none. Something with more to it than that,
  like a region, gets one panel on the left that takes over (`hasPanel`). Undo and redo are in the corner.
  Esc goes back to Pan.
- **Regions** can have holes, separate parts and other regions inside them. The
  smaller one is drawn on top, and a click picks the innermost.
  - Borders go through every corner and wander in between, as far as the region
    says. A side two regions share takes the smaller wander, so it stays one line.
  - Everything about a region is in its one panel: a list of settings that each show
    their value (`PanelSection`), with one open at a time. The open one also sets
    what the mouse does on the map, so there's no second toolbar.
  - Parts that aren't connected share one name, on the largest. A part that needs
    its own name or look is a region of its own.
  - A region's look shrinks with its size on the screen (`region-scale.ts`), so
    lines never take over a small one. Borders are drawn inside their own land, so neighbours don't overlap.
  - A region inside another only shows once it's large enough on the screen: a
    medium one from the middle zooms, a small one up close. Its name and its own
    groups of pins wait with it. The Regions tools always show all of them.
  - Looks to start from are in `map/config/region-looks.ts` and colours in
    `region-colours.ts`. Every detail can be changed after, to any colour.
  - Each region says what happens to its pins: group within it, group with the
    region around it, or never group.
  - Names find their own spot: large, in the middle and next to the regions inside.
    They can be dragged, put on a suggested spot, resized or hidden.
  - Names come before groups. A group in the way slides to the closest free spot in
    its region, and joins another group only when none is free. This holds
    at every zoom, also for a name that only appears between two zoom levels. Single pins never
    move, because they mark a real place.
- **Panels look like the control bar**, not like admin cards: `EditorPanel` and
  `EditorButton` and the pixel font. Solid white is only for the option that's
  picked. No pictures of the map in them: the map behind shows the change. They're as wide as the control bar and right
  under it; on phones they're at the bottom.
- **Panels beside the map:** when a form changes how something on the map looks,
  use a panel next to it instead of a dialog over it, and show the changes right
  away. Each change saves by itself and is one step in the history (a slider when
  it's let go), so there's no Save button. Only something new has Cancel and Add.
- **Things and modes are separate:** a kind of place (pin, project) is one
  entry in `editor-things.tsx` with its forms and how it moves. A mode is one
  entry in `editor-modes.tsx`.
- **Saving:** moves and edits save right away, with Undo and Redo buttons
  (Ctrl/Cmd+Z) instead of a toast. New places save when their form is sent.
- **Nothing is remembered:** admin maps open with every pin shown, and never
  touch what the visitor saved for the public map.
- **Links:** `mapLink` (`lib/map-link.ts`), so the right dimension opens.

### Numbers, time and words

- Durations as `1d 7h`, `3h 32m`, `45m`, not `31h 13m 12s`.
- Dates as `Dec 14`, ranges as `Dec 14 – Dec 29`; add the year only when it
  isn't this year. Daily quest times are UTC and say so.
- Currency is **nugs**. Show amounts with the nug icon (`NugIcon`) before the number, never a coin icon.
- Blocks and items use `ItemTextureIcon`, which draws from the `minecraft-textures` package only. Mobs, places and script events have no package pictures, so they use Phosphor icons. Don't use the synced textures in `public/mc` or anything in `features/rollback/` (`McItemIcon`, `McMobFace`): those belong to Rollback only.
- Sentence case everywhere ("New pin", not "New Pin"). Buttons say what
  they do ("Extend 7 days", "Add rewards").

## Do and don't

Do:

- Put everything in borderless `bg-card` cards on `bg-background`, 8px apart.
- List things as `bg-row` rows inside a card; `bg-row-live` when live or
  selected.
- Show every player with the player row (lists) or head and name (tables,
  24 or 32px).
- Give each card a title, a one-line description and at most one action.
- Use the tint recipe for status; one colour per element.
- Reuse a component from `src/components/admin/`; when a new pattern will be
  reused, add it there and to the components reference.

Don't:

- Add borders or shadows to cards or rows.
- Tint the page, cards or sidebar (no blue, no coloured chrome).
- Use initials or Discord pictures instead of the Minecraft head (the account
  row is the one exception).
- Use hero banners, 30px+ headings, or font weights 500/600.
- Draw charts with vertical grid lines, a left Y axis or a fixed range.
- Mark patrons with a tag, a coloured name or a tinted row.
- Make statuses into tabs, or repeat tab counts in stat chips.
- Give admin maps their own markers or controls.

## Filter bar

How every admin list is searched and filtered
(`src/components/admin/filter-bar.tsx`): the Activity log, Players, Projects,
past quests, a quest's players, and daily Past and Templates.

- **Layout:** search on the left, then one pill per filter, then **+ Filter**.
  On the right: Clear all (only when something is set), the result count,
  sort, Live and Refresh. It stays pinned above a long list.
- **Search:** `FilterSearch`. `/` focuses it, Esc clears it, a spinner
  replaces the magnifier while results load, and Backspace in an empty box
  removes the last filter.
- **Pills:** the pill is the control and the record of what's set, so there
  is no separate row of chips. Unset, it shows the field in grey with a dashed
  edge ("Dimension ▾"). Set, it fills and reads like a phrase ("Action · Mine,
  Place"), past two values a count, with × to remove it.
  - `FilterOptionsPill` for lists: several values by default, `single` for
    one, a search box past 7 options, an icon and a count (`hint`) per
    option. Statuses are a single-choice Status pill with counts.
  - `SortPill` in the bar's `end`: always set, never filled, no ×.
  - `FilterCount` in the bar's `end` for "N results".
  - `FilterPill` with its own editor for anything else: players (the player
    picker), an area (drawn on the map, or two corners applied together), time (quick windows
    first, then a custom range).
- **Which pills show:** the 2–3 filters used most are always on the bar. The
  rest wait behind + Filter (or `F`) and stay on the bar once set; an added
  pill closed without a value goes back.
- **From the data:** `FilterThisButton` puts a funnel beside a value in a
  row, shown on hover, to filter by that value.
- **URL:** filters live in the page's search params, short and without
  empties, so refresh, Back and shared links keep them.
- **No results:** say so and list the set filters as buttons that remove one
  each.
- **Not yet:** "is not" operators (NexusCore can't exclude) and typed syntax
  like `action:place`; the pill is built so both can be added.
