# Design

How the Everthorn site looks and why.

| File | What it is |
|---|---|
| [admin.md](admin.md) | The admin dashboard design language: surfaces, type, colour, patterns, do and don't |
| [components/](components/README.md) | The shared admin components, as designed, and which are built |
| [screens/](screens/README.md) | Every designed admin screen, one image per state |
| [brand.md](brand.md) | Who the site is for, the brand, and the public-facing direction |
| [public.md](public.md) | The public site's design language: what it shares with the admin, what differs, and the wiki's cards, tags and people |

API work the designs depend on is in the
[NexusCore issues](https://github.com/ProtocolPav/nexuscore/issues).

## Working on public UI

Read [brand.md](brand.md) for the direction and [public.md](public.md) for the
rules. Reuse an admin component when it shows the same thing (a player, a
status, a tag), and change its look only through props or a wrapper.

## Working on admin UI

Read [admin.md](admin.md), look at the matching screen in
[screens/](screens/README.md), then build from the components in
`src/components/admin/`. The `admin-ui` skill (`.claude/skills/admin-ui/`)
walks through this for Claude.

The images were exported from the Claude Design canvas the redesign started
in. From here on the code and these docs are the source of truth: when a
screen is built, its image stays as a reference until the real page replaces
it.
