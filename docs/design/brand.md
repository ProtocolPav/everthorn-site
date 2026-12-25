# Brand

Who the Everthorn site is for and how it should feel. The admin dashboard has
its own, stricter rules in [admin.md](admin.md); this file covers the brand
and the direction for public-facing pages, and [public.md](public.md) turns
that direction into concrete rules.

## Users

Mixed-age Minecraft Bedrock players, from casual gamers to dedicated community
members. The audience includes prospective applicants discovering Everthorn
for the first time, active players checking quests and the world map, and
admins managing the community. The emotional context ranges from **excitement
and wonder** on the landing page to **focused productivity** in the admin
dashboard. The community's 7-year history evokes **nostalgia and belonging**:
visitors should feel they're joining something enduring and well cared for.

## Personality

**Crafted. Nostalgic. Communal.**

Everthorn is a mature, long-standing community that values quality and
permanence. The voice is warm and inviting without being saccharine, like a
well-loved server that's always there when you need it.

- **Voice:** friendly, knowledgeable, unhurried. Speaks to players as peers,
  not customers.
- **Tone:** welcoming and confident. Never corporate, never childish.
- **Emotional goals:** belonging, wonder, trust, quiet pride in being part of
  something lasting.

## Two surfaces

| Surface | Direction | Rules |
|---|---|---|
| **Public** (landing, guidelines, events, map, wiki) | Bold, cinematic, community-driven: immersive hero sections, strong visual stories, purposeful motion | This file and [public.md](public.md) |
| **Admin** (dashboard, quests, projects, map editor) | Clean, dense, fast, dark only | [admin.md](admin.md) |

Never mix the moods: public pages inspire, admin pages get work done. They
do share how a thing is shown (a player's head, a project's status, a tag's
shape); see [public.md](public.md).

## Public pages

- **Theme:** dark first, light mode fully supported.
- **Type:** Lato for body text (weight 400) and UI. Minecraft Ten and
  Minecraft Seven for display headings and labels on public pages only,
  never in the admin. Source Code Pro for code and coordinates.
- **Colour:** neutral base with selective accents. The rainbow pastel
  gradient (`#ecd4ff → #ffd9c4 → #fff9d4 → #d4ffd4 → #d4f4ff → #d4dcff →
  #e4d4ff → #ffd4eb`, `--rainbow` in `globals.css`) is the signature brand
  element, used sparingly for calls to action, highlighted text and
  celebrations.
- **Glass:** the site header is a floating glass bar (see Site header in
  [public.md](public.md)). Glass is for headers and floating controls, not
  everywhere.
- **Shape:** rounded corners, soft but not bubbly (`--radius` 10px).
- **Motion:** a key part of the public site, because smooth motion is what
  makes it feel reliable. It tells a story, not decoration: confetti for
  celebrations, smooth page transitions, animated gradients, controls that
  open and settle. The concrete rules are under Motion in
  [public.md](public.md).

## Avoid

- Corporate, sterile SaaS: cold blue-grey dashboards, stock photos.
- Childish or cartoonish UI: the community is family-friendly but the
  interface is mature.
- Aggressive "hardcore gamer" looks: neon on black.
- Generic generated UI: identical card grids, gradient text as a crutch,
  glass on everything.

## Principles

1. **Crafted, not templated.** Reuse components, but add the touches that
   show the site was built for this community: Minecraft fonts and heads, the
   rainbow gradient, custom motion.
2. **Public pages inspire, admin pages empower.**
3. **Dark first, light ready.** WCAG 2.1 AA contrast in both modes.
4. **Motion tells stories.** It shows state changes and guides attention.
5. **Consistency is the brand.** Before creating a new visual pattern, check
   the existing components; when a new pattern is needed, make it reusable.

## Accessibility

- WCAG 2.1 AA contrast minimum.
- Everything interactive is reachable and visibly focusable by keyboard.
- Semantic HTML first; ARIA labels where the meaning isn't visible.
- `prefers-reduced-motion` turns off non-essential animation.
