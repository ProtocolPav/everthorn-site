# Admin screens

The designed admin screens, one image per state. Names, numbers and map
terrain are sample data. Each section notes what works with today's API and
which [NexusCore issue](https://github.com/ProtocolPav/nexuscore/issues) the rest waits on.

The quest editor is not here: it keeps its own design.

## Overview

| Image | State |
|---|---|
| [overview.jpg](overview.jpg) | Today's home, plus range tabs on each chart and three new cards: Active Quests, Coming Up, Projects |

Chart ranges: Daily 7/14/30 days, Weekly 4/8/26/52 weeks, Monthly 6/12/24
months. The longest of each waits on [nexuscore#202](https://github.com/ProtocolPav/nexuscore/issues/202) and shows as Coming soon.
Coming Up reads events from the site config until [nexuscore#194](https://github.com/ProtocolPav/nexuscore/issues/194).

## Players

| Image | State |
|---|---|
| [players.jpg](players.jpg) | Directory: stat chips, search, All/Online/Patrons/Left, filters; Top Playtime, Birthdays, New members |
| [player-profile.jpg](player-profile.jpg) | Profile: header, chips, playtime charts, live map with activity feed, Recent Sessions, Quests, Projects, Character, Account |

Built at `/admin/players` and `/admin/players/$thornyId`, on today's user
endpoints. The directory uses the filter bar (search, Status, Role, Level,
Joined, Sort), kept in the URL; the image still shows the older pill tabs. Past sessions and Joined/Left markers need [nexuscore#199](https://github.com/ProtocolPav/nexuscore/issues/199); the weekly
Top Playtime switch needs [nexuscore#202](https://github.com/ProtocolPav/nexuscore/issues/202). "Where they are" is
`PlayerMap`: it always follows the player and only zooms. Its dotted path starts
when the page opens, because the API doesn't keep past positions.

## Projects

| Image | State |
|---|---|
| [projects.jpg](projects.jpg) | Info tabs Applications · Projects · Declined; Projects tab with pill filters and the card grid |
| [projects-applications.jpg](projects-applications.jpg) | Applications tab: Review, Decline, Approve |
| [projects-declined.jpg](projects-declined.jpg) | Declined tab: who declined, the reason, Reopen |
| [project-dialog.jpg](project-dialog.jpg) | Project dialog with the approval bar, details and Delete |
| [project-decline-dialog.jpg](project-decline-dialog.jpg) | Decline with an optional reason |
| [project-delete-dialog.jpg](project-delete-dialog.jpg) | Delete with type-to-confirm |
| [project-toasts.jpg](project-toasts.jpg) | Toasts with Undo |

Built at `/admin/projects`. The Projects tab uses the filter bar (search,
Status with counts, Owner, Dimension, Sort, grid or list); the image still
shows the older pill filters. The tab, filters, view and the open project
live in the URL (`?tab=applications`, `?project=42`), so the home Projects
card and a player's Projects card open the same dialog. Approve, status
changes and edits (name, description, owner, dimension, coordinates, map pin)
work today; approving and status changes toast with Undo. Decline and the
Declined tab wait on [nexuscore#200](https://github.com/ProtocolPav/nexuscore/issues/200) and show as Coming soon; Delete waits on
[nexuscore#197](https://github.com/ProtocolPav/nexuscore/issues/197). Changing the cover and New project are left out: covers come from
the wiki page, and projects start as applications in Discord.

The dialog differs from the image: links and Close are at the top, and under them
is `ProjectMap`, with the project in the middle and what's around it. It takes the
place of the generated cover; a real cover sits next to it. It moves along with
unsaved coordinates, and "Edit on map" opens the Map Editor on it, in Move mode.

## Quests

| Image | State |
|---|---|
| [quests-now-and-next.jpg](quests-now-and-next.jpg) | Quest board, Now and next: timeline rows with problem notes, the "nothing planned" gap |
| [quests-long-running.jpg](quests-long-running.jpg) | Long-running quests |
| [quests-past.jpg](quests-past.jpg) | Past quests grouped by month |
| [quest-players.jpg](quest-players.jpg) | Single quest, Players tab |
| [quest-results.jpg](quest-results.jpg) | Single quest, Results tab: where players stop, per day, time to finish |
| [quest-activity.jpg](quest-activity.jpg) | Single quest, Activity tab (Coming soon) |
| [quest-player-panel.jpg](quest-player-panel.jpg) | One player's progress in a side panel |

Built at `/admin/quests` and `/admin/quests/$id`. Past quests and a quest's
Players tab use the filter bar (search, Year, Type, Sort; search and Status).
The board's tab, filters and the open player panel live in the URL (`?tab=past`, `?tab=results`,
`?player=1002`). The quest's actions (Extend, Edit and the menu) sit in the top
bar. The four chips stay on the single quest page for now, while we decide
what the tabs replace. The Players tab works today but loads every member
([nexuscore#201](https://github.com/ProtocolPav/nexuscore/issues/201) looks at fixing it). Activity is Coming soon and needs
[nexuscore#199](https://github.com/ProtocolPav/nexuscore/issues/199). The per-day chart still shows accepted and finished only. The quest
editor is unchanged.

The header shows the run as a strip (filled to today, a mark each week), the
quest ID on its own with a copy button, and who made it with their head and a
link to their profile. "How it plays" lists each objective with its block or
mob icon, its targets, its rules (timer, death limit, item in hand, area) and
its rewards with item icons. Players with more than one attempt show "Try N";
their earlier attempts are listed in the progress panel, and edits change the
newest one.

## Daily quests

| Image | State |
|---|---|
| [daily-now-and-next.jpg](daily-now-and-next.jpg) | Live cards, overlap timeline, this week with fixes, further ahead |
| [daily-past.jpg](daily-past.jpg) | Closed dailies with finish rates and a 30-day chart |
| [daily-templates.jpg](daily-templates.jpg) | Templates with weight and finish rate |

Built at `/admin/quests/daily`, with the tab in `?tab=` (`past`, `now`,
`templates`) and Past's and Templates' search on the filter bar in `?q=`; the old `/admin/quests/daily/templates` list redirects to the
Templates tab. The sidebar count is the coming week's days that need a fix
(not generated, or the same template as the day before when more than one
template is on), from
`countDailyIssues` in `src/components/features/quests/daily/lib/daily-board.ts`.

What waits on NexusCore:

- **Finishes per hour** ([nexuscore#201](https://github.com/ProtocolPav/nexuscore/issues/201)): shown as Coming soon on the live cards.
- **Recent finisher heads** ([nexuscore#201](https://github.com/ProtocolPav/nexuscore/issues/201)) and **"Edited by"** ([nexuscore#198](https://github.com/ProtocolPav/nexuscore/issues/198)): left
  out; edited days show "Edited" and the date.
- **Template finish rates** ([nexuscore#144](https://github.com/ProtocolPav/nexuscore/issues/144)): left out of the template cards.
- **Past chart** ([nexuscore#201](https://github.com/ProtocolPav/nexuscore/issues/201)): works today by loading each of the last 30
  dailies' statistics, one call each. Past dailies don't
  say which template they came from, so the Past list leaves it out.
- **Yesterday's template**: the single-day endpoint has no `template_id`, so
  yesterday's live card leaves the template line out.

## Map and pins

No drawings: the Map Editor (`/admin/map`) is the public map with editing
tools. The rules are under [Map](../admin.md#map). Removing pins needs
[nexuscore#197](https://github.com/ProtocolPav/nexuscore/issues/197), and saving regions [nexuscore#109](https://github.com/ProtocolPav/nexuscore/issues/109); until then the region tools only work in
development.

## Activity log

| Image | State |
|---|---|
| [activity-highlights.jpg](activity-highlights.jpg) | Highlights tab, a Coming soon concept |
| [activity-interactions.jpg](activity-interactions.jpg) | Interactions tab, live |
| [activity-filtered.jpg](activity-filtered.jpg) | Interactions tab with filters open |

Built at `/admin/activity`, opening on Interactions (`?tab=highlights`,
`?tab=commands` and `?tab=server` open the others). Interactions works today and is the first
screen on the shared filter bar: search with the `%` wildcard (`/` to focus),
Action and Dimension pills, and Player, Area and Time behind **+ Filter** (`F`),
with time windows (last hour, 24 hours, 7 or 30 days) or a custom range. Every
filter lives in the address, so a filtered view can be shared. Hovering a row
shows funnel buttons to filter by that player, block or dimension. Rows are
grouped by day, live every 10 seconds with Pause, and more rows load as you
scroll. The
controls and column headings stay pinned while the list scrolls. Blocks and
items show their minecraft-textures icon; mobs and script events a Phosphor
icon. Highlights
and Server and staff show a Coming soon banner linking to [nexuscore#199](https://github.com/ProtocolPav/nexuscore/issues/199); the
concept boards above are what they become.

Console commands (`?tab=commands`) is not in the boards and is temporary: it
lists every command sent from the server console on the Geode panel, until the
Activity log has one timeline to put them in. Each row has who sent it, the
exact text, the result and the time, with search, Player and Time filters. It's
read only, and only admins can load it. The commands are saved by
`features/geode-panel/server/run-command.ts`, the only way for the site to send
one.

## Geode panel

No drawings: built straight at `/admin/geode`. On a large screen everything fits
under the top bar, and only the console and the backup list scroll. On a phone
the cards stack, with the console last because it's the longest.

- **Server row**: what the server is doing, its versions, and Restart and Stop
  (or Start). Force kill is in the "⋯" menu, because it's the last resort. Next
  to it are the Players, Uptime and Last backup chips.
- **Updates**: a row for the Minecraft server and each add-on, with the version
  it has and the one it can get. One button installs everything after a dialog
  that says what will happen and how many players are online. The result stays on
  the card: a green line when it worked, an amber note when Geode undid it, a red
  one when it failed. When Geode can't check, the card says so and never "Up to
  date".
- **Console**: the live log with the command box under it.
- **Backups**: newest first, with tabs for hourly, daily and monthly, Back up now
  and Restore. Both need the server to be online, because Geode saves the world
  through the running server.

While Geode is busy (starting, backing up, updating, restoring) the server,
update and backup buttons are off; only Force kill stays. `serverState` in
`src/components/features/geode-panel/lib/server-state.ts` decides that in one
place. An action that fails shows a toast that says why.

The home page keeps its own four chips (`server-overview.tsx`).

## Not designed yet

Events (waits on [nexuscore#194](https://github.com/ProtocolPav/nexuscore/issues/194)), Handbook.
