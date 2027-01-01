# Admin components

The building blocks every admin screen is made from. Each image shows a
component with its variants, as designed.

New shared admin components go in `src/components/admin/`, one file per
component, kebab-case (`player-head.tsx`), named exports. Build each one on
the shadcn component that does the job (`src/components/ui/`) and restyle it
with classes; only write plain markup when shadcn has nothing for it (the
stat chip, the tiles). Small trend charts use Mini chart (recharts), never
a hand-drawn SVG. Update the
**Status** column when one is built, and add a new row (and its image) when a
new reusable part appears. Screen-specific layouts don't belong here.

| Image | What it shows |
|---|---|
| [players.jpg](players.jpg) | Player head (sizes, online, patron), player row, directory row, rank row, rail row |
| [data-and-rows.jpg](data-and-rows.jpg) | Stat chips, card header, tags, item rows, live feed rows, session dividers |
| [controls-and-tabs.jpg](controls-and-tabs.jpg) | Buttons, search and filters, pill tabs, switch, info tabs and their five indicators |
| [states-and-dialogs.jpg](states-and-dialogs.jpg) | Project card, application row, empty states, confirm dialog, toasts, Coming soon |
| [quests.jpg](quests.jpg) | Quest tags, board rows, player progress rows, objective cards, daily live card, template cards |

## Components

All of them are shown with sample data on the **`/admin/design`** page
(`src/routes/admin/design.tsx`). Look there before building a screen, and add
each new part there too.

| Component | File | Status | Notes |
|---|---|---|---|
| Card | `card.tsx` | Built | On shadcn `Card`. `AdminCard` (the borderless card), `AdminCardHeader` (title, trend, description, one action), `TrendTag` |
| Player head | `player-head.tsx` | Built | On shadcn `Avatar`. Minecraft head by XUID, Steve when missing; 24/32/40/56/72; `online`, `patron` |
| Player row | `player-row.tsx` | Built | On shadcn `Item`. `PlayerRow` (lists), `PlayerName` (tables, mentions), `playerFromUser` maps a NexusCore user |
| Tag | `tag.tsx` | Built | On shadcn `Badge`. `Tag` in the tint recipe by tone, with an icon or dot; `RoleTag` |
| Tones | `tone.ts` | Built | The status colours as text, tint, fill and `Progress` classes, plus `questTypeTone` and `projectStatusTone` |
| Stat chip | `stat-chip.tsx` | Built | The home page's server chip (was `features/geode-panel/chips/info-chip.tsx`), now by `tone`. Optional `graph` drawn with Mini chart |
| Split bar | `split-bar.tsx` | Built | How one group splits by status, as one bar cut into tone parts on the track, e.g. a quest's players: finished, playing, not started, failed or dropped |
| Mini chart | `mini-chart.tsx` | Built | On shadcn `ChartContainer` and recharts. Area or line, no axes, in `currentColor`. The only small trend chart |
| Item row | `item-row.tsx` | Built | On shadcn `Item`. `ItemRow` with `IconTile` or `DateTile`; progress goes in `children`. `DateTile` takes `top="weekday"` (weekday over the day, for schedules) and `utc` (for dailies, which run on UTC days) |
| Info tabs | `info-tabs.tsx` | Built | On shadcn `Tabs`. `InfoTabs` (fill or fit) and indicators `TabLine`, `TabSegments`, `TabBar` (shadcn `Progress`), `TabStacked`, `TabSpark` (Mini chart) |
| Coming soon | `coming-soon.tsx` | Built | On shadcn `Badge`, `Item` and `Tooltip`. `ComingSoonTag`, `ComingSoonBanner` with a link to the NexusCore issue, `ComingSoonTooltip` around a disabled button |
| Dimension | `dimension.tsx` | Built | `DimensionIcon` and `DimensionName`: the grass block, netherrack and end stone the live map uses for its layers. Use them wherever a dimension is named |
| Nug | `common/nug-icon.tsx` | Built | Everthorn's currency as crisp pixel art. Put it before every balance and nug reward instead of a coin icon or the word "nugs" |
| Item texture | `common/item-texture-icon.tsx` | Built | A block or item icon from the `minecraft-textures` package, with a muted cube when it has none. Mobs have no package pictures: use a Phosphor icon |
| Copy button | `copy-button.tsx` | Built | Ghost icon button that copies a value, ticks and toasts. Works inside clickable cards |
| Player picker | `player-picker.tsx` | Built | On shadcn `Popover` and `Command`. Searches members through the API as you type; used to change an owner |
| Problem note | `problem-note.tsx` | Built | Amber or red note with a fix button |
| Status note | `status-note.tsx` | Built | How a longer job is going or went, such as a server update: sky while it runs, green, amber or red after. A title, an explanation that scrolls when it's long, and a small button |
| Feed row | `feed-row.tsx` | Built | On shadcn `Item` and `Separator`. `FeedRow`, `SessionDivider`, `LiveToggle` |
| Empty state | `empty-state.tsx` | Built | On shadcn `Empty`. Icon, title, one line, at most one action |
| Toast | `toast.tsx` | Built | On Sonner. `adminToast`: icon, what happened, one line, Undo or one action |
| Pill tabs | `ui/tabs.tsx` | Built | shadcn `Tabs` with `TabsList` and `TabsTrigger` as they are, no wrapper. Only for switching a view or range (Week / Month, grid / list), never for filtering |
| Range tabs | `range-tabs.tsx` | Built | Pill tabs for how far back a chart looks, in a card header. Ranges the API can't serve yet stay greyed out with a "Coming soon" tooltip |
| Filter bar | `filter-bar.tsx` | Built | `FilterBar`, `FilterSearch`, `FilterOptionsPill`, `FilterPill`, `SortPill`, `FilterCount`, `AddFilterButton`, `ClearFiltersButton`, `FilterThisButton`; pills on shadcn `Popover` and `Command`. Rules in [admin.md](../admin.md#filter-bar). Used on every admin list |
| Search | `ui/input-group.tsx` | Built | shadcn `InputGroup` with a magnifying glass addon |
| Progress | `ui/progress.tsx` | Built | shadcn `Progress`; colour it with `toneProgress` |
| Confirm dialog | `common/confirm-dialog.tsx` | Built | On shadcn `AlertDialog`. Icon tile, what happens (`consequences`), type to confirm (`confirmText`) |
| Map | `features/map/base-map.tsx` | Built | The public map for any screen, with `MapExtension`s for what else it does. The Map Editor is `features/map/editor/`. Rules in [admin.md](../admin.md#map) |

Rows set `--surface` to their own grey, so a player head's online dot is
outlined in the colour behind it. Set it yourself if you put a head on a new
surface.

## Existing parts to replace

Every part built before this design that did the same job as a shared
component has been replaced. If you find another, move it over rather than
copying it into a new screen.

The public wiki uses the same tags in its own colours: `CategoryTag` and
`StatusTag` in `features/wiki/page-tags.tsx` wrap `Tag` (see
[`public.md`](../public.md)). The admin uses `Tag` with the
colours in [`admin.md`](../admin.md): quest types through `QuestTypeTag`
(`features/quests/quest-type-tag.tsx`). Durations on admin pages use
`formatShortDuration` from `lib/format.ts` ("1d 7h").

