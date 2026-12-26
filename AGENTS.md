# AGENTS.md

Guidelines for AI agents working in the Everthorn TanStack codebase.

## Tech Stack

- **Framework:** TanStack Start (React 19 meta-framework with SSR)
- **Routing:** TanStack Router (file-based, dot notation for nesting)
- **Data Fetching:** TanStack Query v5
- **Forms:** TanStack Form with Zod v4 validation
- **Styling:** Tailwind CSS v4 (CSS-based config in `src/styles/globals.css`), shadcn/ui (New York style)
- **Icons:** Phosphor Icons (`@phosphor-icons/react`) — preferred. Lucide (`lucide-react`) — secondary, only in shadcn defaults.
- **Build:** Vite 7, TypeScript 5.7 (strict mode), bun as package manager
- **Testing:** Vitest (`vitest.config.ts`). Tests live in `tests/`, one folder per feature or shared folder, one level deep: `features/quests/lib/quest-board.ts` → `tests/quests/quest-board.test.ts`, `src/lib/format.ts` → `tests/lib/format.test.ts`. They import the code with `@/`, so a test stays put when its source moves inside the feature

## Commands

```bash
bun run dev          # Start dev server on port 3000
bun run build        # Production build
bun run serve        # Preview production build
bun run test         # Run all tests
bunx vitest run tests/lib/format.test.ts   # Run single test file
bunx vitest run -t "test name"         # Run tests matching name
bun run check        # The three checks below (CI runs them on every PR)
bun run check:deps   # Import rules from "Where code goes" (.dependency-cruiser.cjs)
bun run check:dead   # Unused files, exports and packages (knip.json)
bun run check:dupes  # Copied code; fails above 1% duplication (.jscpd.json)
```

Run `bun run test` and `bun run check` before you commit. CI
(`.github/workflows/checks.yml`) runs the same on every pull request. When a
check fails, its message says what to move where. No lint or format scripts
are configured. To typecheck manually: `bunx tsc --noEmit` (run
`bun run build` or `bun run dev` once first, to generate `routeTree.gen.ts`).
One known error remains: the commented-out `QuestsSection` on the home page.
Don't add new ones.

## Project Structure

```
docs/
├── guidelines.md     # How Everthorn works and why: the rules with their reasons (shown at /guidelines/explained)
├── design/           # Design language, brand, reference screens and components (start at README.md)
└── api/              # Requests for the NexusCore API
src/
├── components/
│   ├── ui/           # shadcn/ui primitives (45+ files, managed via shadcn CLI)
│   ├── admin/        # Shared admin dashboard parts; what exists is tracked in docs/design/components/
│   ├── common/       # Custom reusable components (our own library: SeamlessSelect, VirtualizedCombobox, etc.)
│   ├── editor/       # Plate rich-text editor kits (shared; the wiki combines them, plus its own link kit)
│   ├── features/     # One folder per feature (quests, map, projects, players, wiki, ...; rollback is temporary)
│   ├── layout/       # Layout components (header, footer, admin sidebar, page header)
│   └── errors/       # Error boundary components
├── api/nexuscore/    # Orval-generated NexusCore client (don't edit by hand)
├── hooks/            # Hooks that are generic or used by several features (use-*.ts)
├── lib/              # Helpers that are generic or used by several features, auth, theme provider
├── config/           # Shared static config (navigation, events, Minecraft options)
├── routes/           # TanStack Router file-based routes
├── styles/           # Global CSS and Tailwind v4 @theme config
└── types/            # Global type declarations only (router.d.ts)
tests/                # Vitest tests: tests/<feature>/ or tests/lib/, tests/hooks/ (one level deep)
```

### Where code goes

- **Domain code one feature uses** (quests, projects, players, wiki, ...)
  lives inside that feature.
- **Domain code several features use** lives in the shared folders, because
  features can't import each other's helpers (see the import rules below).
  For example `lib/projects.ts`, `lib/dimensions.ts`, `hooks/use-players.ts`
  and `config/events.ts`.
- **Generic code** (forms, formatting, debounce, pointer helpers)
  lives in the shared folders, even if only one feature uses it today.

When a second feature needs a feature's helper, move the helper to the shared
folders. A feature folder holds its components plus whichever of these it
needs:

```
src/components/features/<feature>/
├── hooks/            # The feature's hooks
├── lib/              # The feature's helpers
├── config/           # The feature's constants and option lists
├── schemas/          # Zod form schemas (.tsx, use TanStack Form field components)
├── overview/         # Its cards for the admin Overview page
└── types.d.ts        # The feature's types
```

Group a big feature's components into sub-folders by screen or part (for
example `quests/board`, `quests/editor`, `map/layers`, `map/controls`).

Import rules (`bun run check:deps` enforces them):

- Shared code (`src/lib`, `src/hooks`, `src/config`, `components/common`,
  `components/ui`, `components/admin`, `components/editor`) never imports a
  feature.
- A feature never imports another feature's `lib/`, `hooks/`, `config/`,
  `schemas/` or types. If it needs them, either the code is about the other
  feature, so it moves into that feature (as the Overview cards did), or
  several features need it, so it moves to shared code. Using another feature's components is
  fine.
- Screens that combine several features (the admin Overview, the sidebar)
  live in `routes/` or `components/layout/` and import each feature's parts
  there.

### Before you write a hook, helper or option list

Search first, so the same thing isn't written twice:

- Glob `src/**/hooks/use-*.ts`, `src/**/lib/*.ts` and `src/**/config/*.ts`.
- Grep for the API hook or endpoint you are about to call, and for the domain
  word (`quest`, `project`, `dimension`, ...).
- Reuse or extend what you find. If it lives in another feature, follow the
  import rules above instead of copying it.

### Rollback is temporary

Rollback (the yearly recap at `/rollback`) will be removed from the codebase
in future. Keep it easy to delete:

- Nothing outside Rollback imports from `features/rollback`, except the
  entry points listed below. If another screen needs one of its parts, move
  that part out to shared code first (as `NugIcon` and `ItemTextureIcon` were).
- Rollback may import shared code (`components/common`, `src/lib`, `map/lib`),
  never the other way round.
- Rollback-only code stays in `features/rollback`, even code that would
  normally live elsewhere: its Minecraft UI kit (`mc/`), server code
  (`server/`), the asset sync script (`scripts/`) and generated files
  (`generated/`).

Everything outside that folder that belongs to Rollback, so the removal
misses nothing. Keep this list current when you add an entry point:

- Routes: `src/routes/(no-layout)/rollback.*.tsx`, `src/routes/admin/rollback.tsx`,
  `src/routes/api/rollback/card.$gamertag.tsx`
- `RollbackPrewarm` in `src/routes/__root.tsx` and `RollbackSection` in
  `src/routes/_main/index.tsx`
- The `mc-ui.css` import in `src/styles/globals.css`
- `public/mc/` (served by URL, so it can't live in the feature folder)
- Tests: `tests/rollback/`
- `package.json`: the `sync:mc` script (`pngjs` stays: the map's
  `sync:lights` script uses it. So do `satori` and `@resvg/resvg-js`, for the
  quest overview image)
- README: the "Minecraft assets" section

## Code Style

### Imports

Order: external packages → `@/` alias imports → relative imports. Include `.ts`/`.tsx` extensions in import paths (`allowImportingTsExtensions` is enabled).

### Components

- Use **function declarations** (not arrow functions)
- Use **named exports** (export at bottom of file, not default exports)
- Extend native elements with `React.ComponentProps<"element">` or combine with `VariantProps<>`
- Use `data-slot` attributes on all component sub-elements for composition (shadcn convention)

### TypeScript

- Strict mode enabled with `noUnusedLocals`, `noUnusedParameters`, `noFallthroughCasesInSwitch`
- Avoid `any`; use proper typing
- `interface` for object shapes, `type` for unions/intersections
- Types live next to the feature that owns them (`features/<feature>/types.d.ts`) — pure `interface` declarations with `export`
- Infer from Zod: `type FormValues = z.infer<typeof schema>`
- API fields use **snake_case** (matching backend)

### Naming

| Element | Convention | Example |
|---------|------------|---------|
| Files | kebab-case | `use-quests.ts`, `quest-form.tsx` |
| Components | PascalCase | `QuestEditForm`, `ControlBar` |
| Hooks | camelCase with `use` | `useQuests`, `useThornyUser` |
| Schemas | kebab-case in `schemas/` | `quest-form.tsx` |
| API fields | snake_case (from backend) | `quest_type`, `created_by` |

## UI/UX Guidelines

### Design docs

- **Admin dashboard:** follow `docs/design/admin.md`, with the screen and
  component references in `docs/design/`. The `admin-ui` skill
  (`.claude/skills/admin-ui/`) walks through building admin UI. The quest
  editor keeps its own design.
- **Public pages and brand:** `docs/design/brand.md`.
- **How Everthorn works:** `docs/guidelines.md` has the server's rules and the
  reasons behind them. Read it before you write about projects, rules or life on
  the server, and don't make up a reason that isn't there: ask.
- **API gaps:** discuss them first. When a screen needs something NexusCore
  doesn't have, stop and say what's missing, which screen needs it, and whether
  an existing route could cover it. Every new route needs a real use. Only once
  it's agreed, create an issue in [nexuscore](https://github.com/ProtocolPav/nexuscore/issues) and
  add it to the Everthorn Features project on GitHub. The screen can show a
  Coming soon state that links to the issue.

### Visual Coherence (Critical)

All UI must be visually consistent. Before creating new elements:

1. **Check existing components** in `ui/`, `common/`, `features/`
2. **Reuse patterns** — Selects, buttons, inputs must look identical everywhere
3. **Use existing variants** — e.g., Button has `default`, `outline`, `ghost`, `invisible`
4. **Create new variants/components** when a pattern will be reused — don't inline one-off Tailwind overrides

When a reusable pattern emerges, create either:
- A new **variant** on an existing component (e.g., `shiny` button variant)
- A new **common component** in `src/components/common/`

### Styling

- Use `cn()` from `@/lib/utils` for conditional classes (`clsx` + `tailwind-merge`)
- Use CSS variables: `bg-primary`, `text-muted-foreground`, etc. (defined in `globals.css`)
- Tailwind v4 uses `@theme` and `@custom-variant dark` in CSS — no `tailwind.config.js`
- Dark mode: `.dark` class on `<html>`, toggled via `useTheme()` from `@/lib/theme-provider`

### Dialogs & Modals

Use dialogs frequently for: menus, preview panels (center peek, like Notion), confirmations, and forms.

### Toast Notifications (Sonner)

- Use friendly, human-readable messages with icons
- Add actionable buttons (undo, retry, view)
- Use `duration: Infinity` for persistent toasts requiring user action

## Data Fetching

Place hooks in the feature's `hooks/` folder, or in `src/hooks/` when they are generic (see "Where code goes"). Pattern:

```tsx
const API_URL = import.meta.env.VITE_NEXUSCORE_API_URL;

export function useData(id: string | null) {
  return useQuery({
    queryKey: ['data', id],
    queryFn: async () => {
      const response = await fetch(`${API_URL}/endpoint/${id}`);
      if (!response.ok) throw new Error('Failed to fetch');
      return response.json();
    },
    enabled: !!id,
    gcTime: Infinity,
  });
}
```

Query keys: `['resource', id]` or `['resource', 'list', params]`

## Forms & Validation

Use TanStack Form with Zod v4 schemas in the feature's `schemas/` folder (for example `features/quests/schemas/`):

```tsx
export const formSchema = z.object({
  title: z.string().min(3),
  type: z.enum(["option1", "option2"]),
});
export type FormValues = z.infer<typeof schema>;
```

Forms use a custom hook system via `createFormHook()` / `createFormHookContexts()`. Use the Field component system from `@/components/ui/field` consistently. Access field state via `useFieldContext` from `@/hooks/use-form-context`.

## Routing

File-based routes in `src/routes/` using dot notation:
- `quests.index.tsx` — Index route
- `quests.editor.$id.tsx` — Dynamic param route (`$` prefix)
- `_main.tsx` — Layout route (`_` prefix)
- `(redirects)/` — Route group (no URL segment, `()` prefix)
- `__root.tsx` — Root layout (HTML shell, providers, devtools)
- Each route exports `Route` via `createFileRoute()`

## Error Handling

- Throw errors in fetchers (don't return error objects)
- Handle `isLoading`/`isError` states in components
- Use `errorComponent` in route config for boundaries
- Show friendly messages via `sonner` toasts

## Environment Variables

Stored in `.env` (gitignored). Key variables:
- `VITE_NEXUSCORE_API_URL` — Backend API URL
- `VITE_BASE_URL` — App base URL
- `BETTER_AUTH_SECRET`, `BETTER_AUTH_URL` — Auth config
- `DISCORD_CLIENT_ID`, `DISCORD_CLIENT_SECRET` — Discord OAuth
