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
```

No lint, typecheck, or format scripts are configured. To typecheck manually: `bunx tsc --noEmit`.

## Project Structure

```
docs/
├── design/           # Design language, brand, reference screens and components (start at README.md)
└── api/              # Requests for the NexusCore API
src/
├── components/
│   ├── ui/           # shadcn/ui primitives (45+ files, managed via shadcn CLI)
│   ├── admin/        # Shared admin dashboard parts; what exists is tracked in docs/design/components/
│   ├── common/       # Custom reusable components (our own library: SeamlessSelect, VirtualizedCombobox, etc.)
│   ├── features/     # One folder per feature (quests, map, projects, players, wiki, ...; rollback is temporary)
│   ├── layout/       # Layout components (header, footer, admin sidebar, page header)
│   └── errors/       # Error boundary components
├── api/nexuscore/    # Orval-generated NexusCore client (don't edit by hand)
├── hooks/            # Shared React hooks used by more than one feature (use-*.ts)
├── lib/              # Shared utilities, auth, theme provider
├── config/           # Shared static config (navigation, events, Minecraft options)
├── routes/           # TanStack Router file-based routes
├── styles/           # Global CSS and Tailwind v4 @theme config
└── types/            # Global type declarations only (router.d.ts)
tests/                # Vitest tests: tests/<feature>/ or tests/lib/, tests/hooks/ (one level deep)
```

### Where code goes

Code that only one feature uses lives inside that feature, not in the shared
folders. A feature folder holds its components plus whichever of these it needs:

```
src/components/features/<feature>/
├── hooks/            # Hooks only this feature uses
├── lib/              # Helpers only this feature uses
├── config/           # Static config only this feature uses
├── schemas/          # Zod form schemas (.tsx, use TanStack Form field components)
└── types.d.ts        # Types only this feature uses
```

Group a big feature's components into sub-folders by screen or part (for
example `quests/board`, `quests/editor`, `map/layers`, `map/controls`). Only
move something to `src/hooks`, `src/lib`, `src/config` or `components/common`
once a second feature needs it.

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
- `package.json`: the `sync:mc` script and the `pngjs` dependency (`satori`
  and `@resvg/resvg-js` stay: the quest overview image uses them)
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
- **API gaps:** design against them with a Coming soon state and record them
  in `docs/api/nexuscore-requests.md`.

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

Place hooks in the feature's `hooks/` folder, or in `src/hooks/` when several features share them. Pattern:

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
