# Admin components

The building blocks every admin screen is made from. Each image shows a
component with its variants, as designed.

New shared admin components go in `src/components/admin/`, one file per
component, kebab-case (`player-head.tsx`), named exports. Update the
**Status** column when one is built, and add a new row (and its image) when a
new reusable part appears. Screen-specific layouts don't belong here.

| Image | What it shows |
|---|---|
| [players.jpg](players.jpg) | Player head (sizes, online, patron), player row, directory row, rank row, rail row |
| [data-and-rows.jpg](data-and-rows.jpg) | Stat chips, card header, tags, item rows, live feed rows, session dividers |
| [controls-and-tabs.jpg](controls-and-tabs.jpg) | Buttons, search and filters, pill tabs, switch, info tabs and their five indicators |
| [states-and-dialogs.jpg](states-and-dialogs.jpg) | Project card, application row, empty states, confirm dialog, toasts, Coming soon |
| [quests.jpg](quests.jpg) | Quest tags, board rows, player progress rows, objective cards, daily live card, template cards |
| [map.jpg](map.jpg) | Pin markers and states, project/player/cluster markers, glass controls, right-click and layers menus |

## Components

| Component | File | Status | Notes |
|---|---|---|---|
| Player head | `player-head.tsx` | To build | Minecraft head by player; 24/32/40/56/72; `online`, `patron` |
| Player row | `player-row.tsx` | To build | Head, name, @gamertag, value and meta; live when online |
| Stat chip | `stat-chip.tsx` | To build | Tinted tile; tone, icon, label, value, sub, optional spark |
| Card header | `card-header.tsx` | To build | Title, trend badge, description, one action |
| Item row | `item-row.tsx` | To build | Icon or date tile, title, meta, right side |
| Tag | `tag.tsx` | To build | Tint recipe by tone |
| Info tabs | `info-tabs.tsx` | To build | Tabs that join their card; indicators: line, segments, bar, stacked, spark |
| Pill tabs | `common/segmented-control.tsx` | Exists, restyle | Filters and ranges inside a card, optional counts |
| Spark line | `common/sparkline.tsx` | Exists, check | Used by stat chips and info tabs |
| Confirm dialog | `common/confirm-dialog.tsx` | Exists, restyle | Red icon, what happens, type to confirm |
| Coming soon | `coming-soon.tsx` | To build | Violet tag and banner |
| Problem note | `problem-note.tsx` | To build | Amber/red note with a fix button |
| Feed row | `feed-row.tsx` | To build | Live feed item, session divider, Live tag |
| Map markers | `map/markers.tsx` | To build | Pin (by icon), project (by status), player, cluster |
| Map controls | `map/controls.tsx` | To build | Glass dimension switch, coordinates, zoom, layers and right-click menus |
