# everthorn.net

The website and admin dashboard for the Everthorn Minecraft Bedrock community:
the public site, world map, wiki, quests and the staff dashboard.

Built with TanStack Start (React 19), TanStack Router and Query, Tailwind CSS
v4 and shadcn/ui. Data comes from the NexusCore API.

## Getting started

Uses [bun](https://bun.sh). Copy `.env.example` to `.env` and fill it in, then:

```bash
bun install
bun run dev        # http://localhost:3000
```

| Command | What it does |
|---|---|
| `bun run dev` | Dev server on port 3000 |
| `bun run build` | Production build |
| `bun run start` | Run the production build |
| `bun run test` | Run the tests |
| `bun run generate:api` | Regenerate the NexusCore client in `src/api/nexuscore/` from a local NexusCore (`localhost:8000`) |
| `bun run sync:mc` | Sync Minecraft textures and sounds (below) |

There is no lint or typecheck script; typecheck with `bunx tsc --noEmit`.

## Docs

- [`AGENTS.md`](AGENTS.md): code conventions, project layout, data fetching,
  forms and routing.
- [`docs/design/`](docs/design/README.md): the admin design language, the
  brand, and reference screens and components.
- [NexusCore issues](https://github.com/ProtocolPav/nexuscore/issues): what the
  site needs from the API. Discuss new ones first, see "API gaps" in `AGENTS.md`.

## Minecraft assets

Textures and sounds from the game come from Mojang's
[Bedrock resource pack](https://github.com/Mojang/bedrock-samples). Only
Rollback uses them, and everything about them lives in
`src/components/features/rollback/`. The tag is pinned in
`scripts/manifest.ts` there. To update them after a game release,
bump `PACK_VERSION` there and run:

```bash
bun run sync:mc
```

This needs `git` and `ffmpeg`. It rewrites `public/mc/` and Rollback's
`generated/mc-assets.json` and `generated/mc-ui.css`; commit all three.
`public/mc/` stays in `public/` only because the files are served by URL.
Look things up with the helpers in Rollback's `lib/mc-assets.ts`, and use the
`mc-ui-*` classes for nine-slice UI frames. Only files listed in the manifest
are copied, so add new ones there.
