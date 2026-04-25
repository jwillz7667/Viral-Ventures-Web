<!--
Before submitting:
- Read CLAUDE.md if you have not in this session — it sets the bar.
- Run `npm run lint` locally; fix anything that fails.
- Walk the pre-flight checklist below.
-->

## What changed

<!-- One short paragraph. State the change directly; no preamble. -->

## Why

<!-- The problem this solves or the user-visible improvement. Link the issue. -->

Fixes #

## Screenshots / GIFs

<!-- Required for any visual change. Show before & after at the smallest and largest breakpoints. -->

## Risk assessment

- [ ] No security headers (`vercel.json`) changed
- [ ] No new external script / font / image origin
- [ ] No new runtime dependency
- [ ] No public URL or redirect changed
- [ ] No environment variable added or renamed (if added: documented in `README.md` and `.env.example`)

## Pre-flight checklist

- [ ] Loads cleanly in Chrome and Safari at 360 / 768 / 1280 / 1920 px
- [ ] No console errors, no layout shifts
- [ ] `npm run lint` passes
- [ ] All `href`s I added or moved still resolve (incl. cross-folder anchors)
- [ ] Tabbed through every interactive change; accessible name matches visible label
- [ ] Lighthouse ≥ 95 on Performance / Accessibility / Best Practices / SEO for any page I changed
- [ ] I re-read my own diff and cut anything that wasn't load-bearing

## Notes for the reviewer

<!-- Anything non-obvious. Trade-offs accepted. Edge cases considered. -->
