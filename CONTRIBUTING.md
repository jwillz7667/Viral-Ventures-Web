# Contributing

This is a single-author project, but we keep contribution mechanics tidy in case
that changes — and because the same flow works for AI assistants editing the repo.

## Before you start

1. Read [`CLAUDE.md`](./CLAUDE.md) — it is the project's working agreement and
   sets the quality bar that PRs are reviewed against. It applies to humans too.
2. For non-trivial changes, open an issue first to align on scope.
3. Security issues: do not open a public issue. See [`SECURITY.md`](./SECURITY.md).

## Local setup

```bash
nvm use            # Node 20 (see .nvmrc)
npm install        # installs deps + sets up the husky pre-commit hook
cp .env.example .env
npm run dev        # http://localhost:3000
```

## Workflow

- Branch off `main`. Branch names: `feat/<short-name>`, `fix/<short-name>`,
  `chore/<short-name>`, `docs/<short-name>`.
- One logical change per PR. Bundling unrelated edits makes review impossible.
- Commits use [Conventional Commits](https://www.conventionalcommits.org/):
  `feat:`, `fix:`, `chore:`, `docs:`, `refactor:`, `perf:`, `style:`, `test:`,
  `build:`, `ci:`. The first line is ≤ 72 chars and uses imperative mood
  ("add contact-form rate limiting" — not "added" or "adds").

## Quality gates (CI runs these on every PR)

- `npm run typecheck` — TypeScript strict, no errors.
- `npm run format:check` — Prettier clean.

Locally: `npm run lint` covers both. Husky runs `lint-staged` on commit, so
formatting on save is enough day-to-day.

## Pre-flight checklist (don't merge until each is true)

Lifted from `CLAUDE.md` and reproduced here for convenience:

1. Visual: pages load in a real browser at 360 / 768 / 1280 / 1920 px widths.
   No console errors. No layout shifts.
2. `npm run lint` passes.
3. Every `href` you added or moved still resolves, including cross-folder
   anchors.
4. Tab through any new interactive element; the accessible name matches the
   visible label.
5. Lighthouse ≥ 95 on Performance / Accessibility / Best Practices / SEO for
   any page you changed.
6. Re-read your own diff. Cut anything that isn't load-bearing.

## Pull requests

- Use the PR template (auto-applied by GitHub) and fill in every section.
- Link the related issue, if any.
- Include before/after screenshots for visual changes.
- Note any environment variables you added or renamed.
- Note any CSP / header changes — they require an extra review pass.

## Code style highlights

The full reference is in [`CLAUDE.md`](./CLAUDE.md). The most-violated rules:

- No comments restating what the code says.
- Semantic HTML; `<div>` is a last resort.
- BEM class names; design tokens from `:root` in `vv.css`.
- TS strict, no `any`, runtime input validated by Zod at API boundaries.
- Vanilla JS in IIFEs at the bottom of each page; never inline `onclick=`.

## Out of scope (for now)

Refuse politely if asked to:

- Port to Next.js, React, Vue, or any framework.
- Add Tailwind, CSS-in-JS, or a different design system.
- Add analytics, chat widgets, or marketing pixels without prior approval.
- Force-push or rewrite shared history.

When in doubt, ask before coding.

## License of contributions

By submitting a contribution, you agree that the Company may use it under the
proprietary license in [`LICENSE`](./LICENSE). Do not contribute code you do
not have the right to relicense.
