# NexusCore feature requests

What the NexusCore API needs for the redesigned admin dashboard. Each request
lists the screens that use it, the endpoints, and what the screen shows until
it lands. The screens are in [`docs/design/screens/`](../design/screens/README.md).

- **Designed:** a screen is designed around it.
- **Proposed:** found while designing; the screen works around it today.
- Endpoints are marked **New**, **Changed** (an existing endpoint changes) or
  **Exists**.

| # | Request | Status | Area |
|---|---|---|---|
| 01 | [Quest activity feed](#01-quest-activity-feed) | Designed · part of 13 | Quests |
| 02 | [Declined status for projects](#02-declined-status-for-projects) | Designed | Projects |
| 03 | [Delete and restore](#03-delete-and-restore) | Designed | Everything |
| 04 | [Sessions for one player](#04-sessions-for-one-player) | Proposed · part of 13 | Players |
| 05 | [Weekly playtime leaderboard](#05-weekly-playtime-leaderboard) | Proposed | Players |
| 06 | [Longer playtime history](#06-longer-playtime-history) | Designed | Home |
| 07 | [Events](#07-events) | Proposed | Community |
| 08 | [Players on one quest](#08-players-on-one-quest) | Designed | Quests |
| 09 | [Hourly quest statistics](#09-hourly-quest-statistics) | Designed | Dailies |
| 10 | [Daily history with stats](#10-daily-history-with-stats) | Designed | Dailies |
| 11 | [Template statistics](#11-template-statistics) | Designed | Dailies |
| 12 | [Edited by](#12-edited-by) | Designed · part of 13 | Quests |
| 13 | [Activity feed](#13-activity-feed) | Proposed | Everything |
| 14 | [Quest board overview](#14-quest-board-overview) | Proposed | Quests |
| 15 | [Wiki pages for pins](#15-wiki-pages-for-pins) | Designed | Map |
| 16 | [A presence watching you](#16-a-presence-watching-you) | Proposed | Map |
| 17 | [Time in the live world](#17-time-in-the-live-world) | Proposed | Map |
| 18 | [Dimension of quest areas](#18-dimension-of-quest-areas) | Proposed | Map |
| 19 | [Rough areas for visit objectives](#19-rough-areas-for-visit-objectives) | Proposed | Map, quest editor |
| 20 | [Map regions](#20-map-regions) | Designed | Map |
| 21 | [Weather in the live world](#21-weather-in-the-live-world) | Proposed | Map |
| 22 | [Blood moons and solar eclipses](#22-blood-moons-and-solar-eclipses) | Proposed | Map |

---

## Quests and dailies

### 01 Quest activity feed

Record what happens on a quest as events, so staff can see who is stuck, who
just finished and who changed something by hand. Becomes a filter on
request 13 (`/activity?quest_id=`).

- **Used on:** Quest · Activity tab.
- `GET /v1/guilds/me/quests/{id}/events` — **New.** Newest first, paged with
  `?cursor=`, filter with `?type=` and `?thorny_id=`.
- `GET /v1/guilds/me/users/{id}/quest-events` — **New.** The same feed for one
  player.
- **Event types:** `accepted`, `objective_progress`, `objective_done`, `died`,
  `finished`, `failed`, `dropped`, `staff_edit`. Each event: type, thorny_id,
  objective index, amount, time, and `changed_by` for staff edits. Rewards go
  on `finished`.
- **Until then:** the tab shows a Coming soon banner over sample events.

### 14 Quest board overview

The quest board and the sidebar count load statistics one quest at a time
(`useQuestBoardStats`). One endpoint could return everything at once.

- **Used on:** Quests board, sidebar · Quests count.
- `GET /v1/guilds/me/quests/statistics/overview` — **New.** Returns:
  - `counts`: `total`, `active`, `scheduled`, `expired`, `ending_within_7d`.
  - `engagement_30d`: `accepts`, `started`, `completed`, `failed`,
    `unique_players`, `avg_completion_rate`, `median_completion_seconds`
    (nullable).
  - `daily_rollup_30d`: one `{ date, accepts, completions }` per day.
  - `top_quests`: `{ quest_id, title, accepts, completion_rate }`.
  - `needs_attention`: `{ quest_id, title, reason, detail }`, where `reason` is
    `low_start_rate`, `high_dropoff` or `ending_soon_no_completions`.
- **Until then:** the board requests each quest's statistics separately.

### 08 Players on one quest

There is no way to list who is on a quest. Today the quest page loads quest
progress for every member, one request each, and keeps the ones for this
quest.

- **Used on:** Quest · Players tab; Daily · live cards, recent finishers.
- `GET /v1/guilds/me/quests/progress/user/{thorny_id}` — **Exists**, one player
  at a time.
- `GET /v1/guilds/me/quests/{id}/progress` — **New.** Each player's latest
  attempt on this quest with status and objective progress; `?status=`,
  `?sort=-end_time`, paged.
- **Until then:** the Players tab keeps loading every member; live cards leave
  out the finisher heads.

### 09 Hourly quest statistics

Quest statistics are broken down by day. A daily lasts 30 hours, so a per-day
chart has only two bars.

- **Used on:** Daily · live cards, finishes per hour.
- `GET /v1/guilds/me/quests/{id}/statistics` — **Changed.** Add
  `hourly_activity`: hour, accepts, completions, failures, abandonments.
- **Until then:** live cards leave out the Finishes per hour chart.

### 10 Daily history with stats

The Past tab needs every closed daily in a date range, with its template and a
stats summary, in one call. The quest list has no `template_id`, and stats
would take one call per day.

- **Used on:** Daily · Past tab, list and 30-day chart; the "61% this month"
  summary.
- `GET /v1/guilds/me/quests/daily/history?from=&to=` — **New.** Paged
  `DailyQuestOut` with `template_id` and accepts, completions,
  completion_rate, median_completion_time_seconds; `?template_id=` filter.
- **Until then:** the list uses the quest list filtered to dailies plus one
  statistics call per row, without the template name; the chart and month
  summary are left out.

### 11 Template statistics

How well each template does, so staff can tune weights and retire ones nobody
finishes.

- **Used on:** Daily · Templates ("80% over 19 runs"); live cards
  ("Template avg 49%").
- `GET /v1/guilds/me/quests/daily/templates` — **Changed.** Add `runs`,
  `avg_completion_rate` and `avg_accepts` to each template.
- **Until then:** template cards and live cards leave out the finish rate.

### 12 Edited by

Quests have `last_edited_at` but not who made the edit. Dailies that staff
change by hand should say who changed them. Staff events in request 13 carry
the actor; keep `last_edited_by` on quests for the header.

- **Used on:** Daily · This week and Further ahead; quest page header.
- `GET /v1/guilds/me/quests/{id}` — **Changed.** Add `last_edited_by: UserOut`
  next to `last_edited_at`.
- **Until then:** days show an Edited tag and the time, without a name.

---

## Projects and deleting

### 02 Declined status for projects

A refused application gets its own status, a reason and who made the call,
instead of being parked as Available.

- **Used on:** Projects · Declined tab; decline dialog; project dialog.
- `POST /v1/guilds/me/projects/{id}/status` — **Changed.** Accepts `declined`
  and an optional reason; stores `changed_by`.
- `GET /v1/guilds/me/projects?status=declined` — **Changed.** Filter the list
  by status.
- **Until then:** Decline can't be built; applications stay in the queue.

```ts
// StatusEnum
ongoing | completed | abandoned | pending | declined

// StatusIn (POST …/projects/{id}/status)
{ status: StatusEnum, reason?: string }   // max 500, posted to the thread

// StatusOut
{ status, since, reason: string | null, changed_by: number | null }  // thorny_id
```

Allowed changes (anything else is `409 Conflict`, so a declined project can't
jump straight to Completed):

| From | To | Action |
|---|---|---|
| Pending | Ongoing | Approve |
| Pending | Declined | Decline, reason optional |
| Declined | Pending | Reopen |
| Ongoing ↔ Completed ↔ Available | | Unchanged |

The bot posts the reason in the project's Discord thread when it's set.

### 03 Delete and restore

One soft-delete pattern for every resource, with 30 days to restore. The Undo
button on the toast calls restore.

- **Used on:** project dialog, delete dialog, Undo toasts; later pins, quests
  and wiki pages.
- **Until then:** there is no Delete button anywhere except daily templates,
  which already have one.

```
DELETE /v1/guilds/me/{resource}/{id}
  → 204 No Content
  → 404 not found, or already deleted
  → 403 not staff
  → 409 blocked (says why, e.g. quest has progress)

POST /v1/guilds/me/{resource}/{id}/restore
  → 200 the restored object
  → 410 past the 30-day window
```

- **Soft delete.** The row gets `deleted_at` and `deleted_by`. Lists and
  lookups skip it, so it behaves as gone.
- **Undo is a restore.** Restore works for 30 days, then a nightly job removes
  the row for good.
- **Staff only.** Owner and Community Manager roles, same as editing.
- **Logged.** Each delete and restore goes into the activity feed.
- **Links are cleared, not cascaded.** Deleting a project unlinks its pin;
  deleting a pin clears the project's `pin_id`. Restore puts the link back.

| Method | Path | What it does | Status |
|---|---|---|---|
| POST | `/v1/guilds/me/projects/{id}/status` | Accepts `declined` and an optional reason | Changed |
| GET | `/v1/guilds/me/projects?status=` | Filter the list by status | Changed |
| DELETE | `/v1/guilds/me/projects/{id}` | Soft delete; unlinks the pin; thread and wiki stay | New |
| POST | `/v1/guilds/me/projects/{id}/restore` | Undo within 30 days | New |
| DELETE | `/v1/pins/{id}` | Soft delete; clears `pin_id` on its project | New |
| POST | `/v1/pins/{id}/restore` | Undo within 30 days | New |
| DELETE | `/v1/guilds/me/quests/{id}` | `409` once a player has progress; end the quest instead | New |
| POST | `/v1/guilds/me/quests/{id}/restore` | Undo within 30 days | New |
| DELETE | `/v1/guilds/me/wiki/{id}` | Soft delete; projects linking to it show no wiki link | New |
| DELETE | `/v1/guilds/me/worlds/items/{id}` | Soft delete a world item | New |
| DELETE | `/v1/guilds/me/quests/daily/templates/{id}` | Move to the same soft delete, add `/restore` | Changed |
| DELETE | `/v1/guilds/me/quests/progress/user/{id}/active` | Abandons a player's quest; not a delete, keep as is | Exists |

Users are never deleted; a player who leaves is set inactive, as today.

**Dashboard side**, once the client is regenerated: `useDelete…` and
`useRestore…` hooks per resource; one shared confirm dialog (red icon, what
happens in a short list, type the name to confirm for things with history);
one toast with Undo for 10 seconds; Delete at the bottom left of the project
dialog. The quest editor is not touched; Delete for quests lives on the quest
list.

---

## Players and playtime

### 04 Sessions for one player

The session list can be filtered by time and whether it is active, but not by
player. Becomes a filter on request 13 (`/activity?kinds=session&thorny_ids=`).

- **Used on:** player profile · Recent Sessions and Activity.
- `GET /v1/guilds/me/sessions?thorny_id={id}` — **Changed.** Add a player
  filter next to `active`, `time_start` and `time_end`.
- **Until then:** Recent Sessions shows only the session in progress, which
  the online list already gives. The feed shows no Joined or Left markers.

### 05 Weekly playtime leaderboard

The playtime leaderboard only takes a month. Top Playtime on the Players page
has a Week and Month switch.

- **Used on:** Players · Top Playtime.
- `GET /v1/guilds/me/leaderboard/playtime/{month}` — **Exists**, by month.
- `GET /v1/guilds/me/leaderboard/playtime/week/{iso_week}` — **New.** The same
  list for one ISO week, e.g. `2026-W51`.
- **Until then:** the switch shows Month only.

### 06 Longer playtime history

The guild playtime endpoint returns a fixed window: 14 days, 8 weeks and 13
months. The home charts have range tabs that go further back.

- **Used on:** Home · Daily, Weekly and Monthly Playtime range tabs.
- `GET /v1/guilds/me/playtime?days=30&weeks=52&months=24` — **Changed.** How
  far back each series goes, with today's window as the default.
- Add `week_start` (the Monday, as a date) to each `weekly_playtime` entry.
  The SQL already selects a `year`, but the response model drops it, and the
  calendar year of a week's start isn't the ISO year anyway.
- **Until then:** 30D, 26W, 52W and 24M show greyed out with "Coming soon".
  The site dates weekly points by counting back from this week, which is right
  as long as the API keeps sending one entry per week, newest first.

---

## Events

### 07 Events

Events live in a config file in the site, so staff need a code change to add
one. An events resource lets them be managed from the dashboard.

- **Used on:** Home · Coming Up; sidebar · Events.
- `GET /v1/guilds/me/events` — **New.** Upcoming and past, `?from=` and `?to=`.
- `POST /v1/guilds/me/events` — **New.** Title, starts_at, ends_at, location,
  description.
- `PUT /v1/guilds/me/events/{id}` — **New.** Edit.
- `DELETE /v1/guilds/me/events/{id}` — **New.** Follows request 03.
- **Until then:** Coming Up reads the config file, and the Events page isn't
  designed yet.

---

## Map

### 15 Wiki pages for pins

A project has a wiki page, so its map popup is that page's card. Landmarks,
shops and farms should be able to have one too. The link is optional: most
pins won't have a page at first.

A pin linked to a project (`pin_id` on the project) already opens that
project's page, so this is for pins without a project.

- **Used on:** public map · pin popups; later the Map Editor, to pick the page.
- `GET /v1/pins` and `GET /v1/pins/{id}` — **Changed.** Add
  `wiki_slug: string | null`, like `wiki_slug` on a project.
- `POST /v1/pins`, `PUT /v1/pins/{id}` and `PATCH /v1/pins/{id}` — **Changed.**
  Accept `wiki_slug`; `null` removes the link. An unknown slug is refused.
- **Deleting the page** clears `wiki_slug`; the pin stays. Renaming its slug
  updates the link.
- **Until then:** the popup is the same card, filled with the pin's own name,
  description and coordinates. It has a drawn cover and no link.

### 16 A presence watching you

Clicking a player on the public map follows them around. For fun, the game
tells that player: "You feel a presence watching you...".

- **Used on:** public map · following a player.
- `POST /v1/guilds/me/online/{thorny_id}/watch` — **New.** The site calls it
  once when someone starts to follow. The server sends the message to that
  player in the game, picked at random from a few lines.
- **Never says who it is,** and the site doesn't send who's watching.
- **Not too often:** one message per player every ten minutes or so, however
  many people follow them. The server decides, since anyone can call this.
- **Hidden or offline players:** answers the same but sends nothing, so it
  doesn't give away that a hidden player is online.
- **Until then:** following works, the player just doesn't notice.

---

### 17 Time in the live world

The map can show the Overworld at any time of day. It should follow
the time in the live world, so visitors see the same sky as the players.

- **New:** the world's full time, as the game stores it: one whole number of
  ticks since the world began, which never starts over. A day is 24000 ticks.
  Once a minute is often enough, because a day takes 20 minutes.
- **Why the full time:** it also gives the day's number. Each day has its own
  clouds and its own moon phase, the same for every visitor.
- **Until then:** the map counts the days from the real date, so every visitor
  sees the same time, but not the one in the game. To connect it, change
  `liveTicks` in `use-daylight.ts`.

---

### 18 Dimension of quest areas

The map shows signed-in players where their quest sends them. Waypoints say
which dimension they are in, but the `location` customization doesn't.

- **New:** `dimension` on `LocationCustomization`, like the one on `Waypoint`.
  Default: `minecraft:overworld`.
- **Until then:** the map uses the dimension of the objective's first
  waypoint, or the Overworld when it has none.

---

### 19 Rough areas for visit objectives

A `visit` objective tells players in words where to go, and that can be a
riddle. So the map lists only its text, under search, and never where it is.
For ordinary visits, a rough area on the map would help. Only the quest maker
knows which of the two it is.

- **Maybe new:** `map_area` on `VisitTargetModel`, off by default: whether the
  map may show a rough area with the place somewhere inside. It also needs a
  switch in the quest editor.
- **If so:** the API makes up that area, and it's never centred on the place.
- **Also:** a player's quest should leave out the `coordinates` of `visit`
  targets. Today anyone who looks at the data can read the answer.
- **Until then:** quest makers who want to help add a waypoint or a location.
  The map shows both exactly.

---

### 20 Map regions

Named areas of the Overworld, like the Shroomlands: a name, a colour, a look and
their land. Staff draw them in the Map Editor and everyone sees them on the map.

- **Used on:** Map Editor, public map.

```
{
  id, name, color: "#e11d48",
  parts: [{ outline: [[x, z], ...], holes: [[[x, z], ...], ...] }, ...],
  style: { line: "solid" | "double" | "dashed" | "dotted" | "none",
           line_color: "#f8fafc" | null, width: 2,
           fill: "glow" | "edge" | "plain" | "striped" | "crossed" | "dotted" | "none",
           strength: 1, wander: 16 },
  pins: "own" | "around" | "loose",
  name_spot: [x, z] | null,
  name_size: 1
}
```

| Method | Path | What it does | Status |
|---|---|---|---|
| GET | `/v1/guilds/me/regions` | Every region | New |
| POST | `/v1/guilds/me/regions` | Add one | New |
| PATCH | `/v1/guilds/me/regions/{id}` | Change any of its fields | New |
| DELETE | `/v1/guilds/me/regions/{id}` | Soft delete, with `/restore` as in 03 | New |

- **Parts** are land that isn't connected, at least one. **Holes** are land inside
  a part that isn't in the region.
- **Every outline** is at least 3 corners on whole blocks, in order, without
  repeating the first one at the end.
- **Style:** without a `line_color` the border has the region's colour. `width` is 1 to 8, `strength` 0.2 to 3 and `wander` 0 to 48 blocks.
  It could be one JSON column: only the map reads it.
- **Pins:** whether its pins group within it, with the region around it, or never.
- **Name:** without a `name_spot` the map finds one. A `name_size` of 0 hides it.
- **Regions inside regions** need no field: the map works it out from the land.
- **Undo:** undoing an added region deletes it, and redoing it restores it.
- **Staff only** to change, public to read.
- **Until then:** the tools work in development on made-up regions, and
  changes are gone after a reload. In production they say Coming soon. To
  connect them, load regions in `use-map-regions.ts` and save them in
  `use-map-edits.ts`.

### 21 Weather in the live world

The map shows clouds, rain and thunderstorms over the Overworld. They should
follow the weather in the live world, like the time of day (request 17).

- **New:** the world's current weather: `clear`, `rain` or `thunder`. It fits
  in the same response as the time, once a minute.
- **Until then:** it never rains for visitors. Staff can try every weather in the
  Sky mode of the Map Editor.
- **Already there:** the border sizes (`WorldOut`). The map reads them as blocks
  from spawn to the border, and uses 2000 when there are none.
- **Also useful:** when the weather last changed. The map shows a rainbow for
  five minutes after rain. Until then, only visitors who had the map open when
  the rain ended see it.

### 22 Blood moons and solar eclipses

The map can show both, but they also change the game (`ProtocolPav/amethyst`
issues 134 and 135), so the server decides when they come.

- **New:** the event going on in the live world: `blood_moon`, `solar_eclipse` or
  none, with when it started and when it ends. It fits next to the time and the
  weather (requests 17 and 21), in the same response.
- **In game time:** start and end are full times as in request 17, so the map and
  the game begin and end together.
- **Until then:** neither ever shows by itself. They can be tried out in the
  Sky mode of the Map Editor.

## Activity

### 13 Activity feed

One feed of everything that happens in the world: sessions, quests, deaths,
building, projects, server and staff. Most of it is already stored in
separate tables; the rest needs recording. Folds in requests 01, 04 and 12.

- **Used on:** Activity log · Highlights tab; player profile · Activity and
  Recent Sessions; quest · Activity tab; Home later.
- **Until then:** the Activity log shows the Interactions tab only;
  Highlights and Server and staff are Coming soon.

#### What NexusCore already has

Read from the NexusCore schema and routes (Dec 2026).

| Where | What it holds | Becomes | Gap | Today |
|---|---|---|---|---|
| `events.connections` | connect / disconnect, time, player, ignored | Joined, Left, session length | No dimension or place at join | Stored |
| `events.interactions` | mine, place, kill, use, die, scriptevent; block or mob, held item, dimension, coordinates | Building, combat, deaths (cause), script events | Huge volume; no rollups, so grouping scans raw rows | Stored |
| `quests_v3.quest_progress` | accept, start and end time, status | Accepted, started, finished, failed, abandoned | `abandoned` covers both "dropped" and "ran out of time" | Partly |
| `quests_v3.objective_progress` | per objective: start, end, status, current counts | Objective started, objective done | Counts are overwritten, so no "mined 8 Blue Ice" steps; staff edits look like play | Partly |
| `quests_v3.reward` | rewards per objective | Reward given (derived) | Payout is never recorded on its own | Partly |
| `quests_v3.daily_quest`, `daily_template` | one quest per day, template, created_by, created_at | New daily, template added | No record of rerolls or who generated a day | Partly |
| `quests_v3.quest` | created_by, last_edited_at | Quest created, quest edited | No editor and no before/after | Partly |
| `projects.status` | status and since, full history | Applied, approved, completed, abandoned | No who and no reason | Partly |
| `rollback.view` | opened_at, completed_at, shared_at | Opened, finished, shared their Rollback | | Stored |
| `users.user` | join_date, level, xp, balance, role, patron, active, whitelist, location, dimension, hidden | First joined | Everything else is overwritten on update: no level-ups, balance, role or whitelist history | Current value only |
| `projects.pins`, members, `server.items` | pins, project members, altar item uses | — | No timestamps or history | Current value only |
| `POST /relay` | chat, server start / stop / crash, join / leave | — | Forwarded to Discord and dropped; the best source for server events | Not stored |

#### Four phases

Each phase ships on its own. Phase 1 needs no new data, so Highlights can go
live first with what is already stored.

1. **One feed from what is stored.** A read-only `GET /activity` that unions
   connections, quest_progress, objective_progress, projects.status,
   daily_quest, rollback.view and deaths from interactions into one event
   shape. Interactions appear only as minute rollups (`kinds=build`), so the
   feed stays readable. Covers requests 01 and 04.
2. **Start recording what is missing.** A new append-only `events.activity`
   table that services write to when something changes:
   - user updates compare old and new: level-up, balance change (with a
     reason), role, patron, whitelist, dimension change;
   - `/relay` also saves start, stop, crash (and chat, if wanted) before
     forwarding;
   - staff actions carry the actor: quest edits with before/after, project
     status with who and reason, progress edited by hand, rerolls. Replaces
     request 12;
   - expiring a quest writes `expired` instead of `abandoned`.
3. **Live.** `GET /activity/stream` as server-sent events fed by Postgres
   `LISTEN / NOTIFY` on insert, instead of polling page 1 every 10 seconds.
   Clients that can't stream use `?after=` to fetch only what is new.
4. **Rollups and retention.** `events.interaction_rollup` per player, type,
   block or mob, chunk and minute, feeding grouped rows, the summary and a map
   heatmap. Decide how long raw interactions are kept; rollups stay. Optional
   named regions (from map regions or pins) so events can say "inside
   Saltmarsh Docks".

#### The API

One event shape for every kind, so the site needs one row component.

```ts
// ActivityOut
{
  id:          string,          // "conn:8812", "qp:301:done", "act:551"
  time:        datetime,
  kind:        "session" | "quest" | "combat" | "build" | "progress"
             | "project" | "server" | "staff" | "milestone",
  type:        string,          // joined, objective_done, died, level_up…
  actor:       number | null,   // thorny_id; null for server events
  target:      { type: "user" | "quest" | "project" | "pin" | "region", id } | null,
  dimension:   string | null,
  coordinates: [x, y, z] | null,
  count:       number,          // 24 for "mined 24 Deepslate"
  data:        object           // per type, e.g. { cause: "creeper" }
}
```

| Method | Path | What it does | Status |
|---|---|---|---|
| GET | `/v1/guilds/me/activity` | Filters: kinds, types, thorny_ids, quest_id, project_id, dimensions, coordinate box, time_start/end. Paged by `before`/`after` cursors, newest first | New |
| GET | `/v1/guilds/me/activity/summary` | Counts per kind or type per hour or day, by player or place. Feeds Last hour, Busiest places and the heatmap | New |
| GET | `/v1/guilds/me/activity/stream` | Server-sent events with the same filters. Phase 3 | New |
| GET | `/v1/guilds/me/users/{thorny_id}/activity` | Shortcut for one player: the profile feed and Recent Sessions | New |
| GET | `/v1/guilds/me/interactions` | Stays as the raw search behind the Interactions tab | Exists |
| POST | `/v1/guilds/me/relay` | Also stores server events before forwarding. Phase 2 | Changed |

#### Open questions

- Chat and commands: record them at all? If yes, visible to the Owner only.
- How long to keep raw interactions once rollups exist.
- Where regions come from: map regions, project areas, or pins.
- Can the add-on send dimension changes and AFK, or only what it sends today?
