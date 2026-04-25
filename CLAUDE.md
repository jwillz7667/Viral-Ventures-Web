# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

> **Read this entire file before touching anything in the repo.** It is loaded into context at the start of every session — treat it as the project's working agreement, not background reading.

---

## 1. Mission framing

This is the production marketing site for **Viral Ventures LLC** — a one-person studio whose founder's reputation is the product. Every shipped line is a public representation of his craft, so the working assumption is **senior-engineer rigor on every change**. The bar is "a senior reviewer signs the PR without comment." If you'd be embarrassed to defend a shortcut in a code review, it doesn't ship.

Three rules govern everything:

1. **No half-work.** Production-ready or not committed. Zero placeholders, TODOs, stubs, mock data, dead code paths, "we'll come back to this," commented-out experiments, or scaffolds that aren't wired up. If you can't finish it cleanly, leave it untouched and report why.
2. **No bloat.** Don't add abstractions, dependencies, frameworks, build steps, or "future-proofing" the task didn't ask for. The smallest change that fully solves the problem is the correct change. Three similar lines beats a premature helper.
3. **No surprises.** Verify everything you ship — types compile, lint passes, page loads in a browser, API call returns 200, animation still runs. If a check is impossible from your environment, say so explicitly in the report and name the gap. Never claim "done" on faith.

These rules are non-negotiable. Every other section in this file is a concrete application of them.

---

## 2. Pre-task ritual (do this every time)

Before the first edit on a task:

1. **Re-read this file.** Standards drift; refresh them.
2. **Read the target file in full** plus any file it imports or references whose behavior you don't already have a complete mental model of. Skimming costs more than it saves.
3. **Check `vercel.json` and `package.json`** for routing rules, security headers, function config, and scripts that constrain your change.
4. **Inspect the existing pattern** for what you're about to add. The repo has established idioms (IIFE-wrapped JS modules, BEM CSS, Zod-validated APIs). Match them. If you have a strong reason to break one, stop and ask first.
5. **Plan the diff in your head before you write it.** Smaller is almost always better.

When the task is complete, run the **Pre-flight checklist** in §11 before reporting "done." If any item fails, the work is in progress, not done.

---

## 3. The product

- A solo studio building polished iOS apps, web apps, and AI prototypes.
- Three live products surfaced on the homepage: **Promptomize**, **ProEstimate AI**, **CarCampro**.
- Tone: editorial, confident, understated. Plain sentences. No marketing fluff. No emoji in product copy, source files, or commit messages — anywhere a user or another developer might read it.
- Brand palette: bone (cool whites + light blues) and ink (deep navy), with `--accent` mid-blue. Lime (`#C6F24E`) belongs to `jw.html` (the alternate Justin Williams personal portfolio) and never appears in the Viral Ventures palette.

---

## 4. Architecture

Static-first marketing site deployed on **Vercel**. No SSR framework, no client-side router, no bundler. HTML pages are served directly. One Vercel serverless function (`api/inquiry.ts`) handles the contact form. That is the whole shape — keep it that way.

```
/
├── index.html              ← Viral Ventures studio (homepage; primary surface)
├── jw.html                 ← Alternate "Justin Williams" personal portfolio (kept; not linked from main site)
├── 404.html                ← Custom 404
├── privacy.html, terms.html
├── products/               ← Per-product case studies
│   ├── promptomize.html
│   ├── proestimate.html
│   └── carcampro.html
├── writing/                ← Long-form essays
│   └── *.html (×4)
├── vv.css                  ← Site stylesheet (every page in the VV brand uses it)
├── assets/                 ← Logos, product screenshots referenced by HTML
├── api/
│   └── inquiry.ts          ← Vercel serverless: contact form handler
├── vercel.json             ← Routing, security headers, function runtime
├── package.json            ← Private; metadata, scripts, dev dependencies
├── tsconfig.json           ← TS config (scope: api/)
├── sitemap.xml, robots.txt
└── .github/                ← CI, dependabot, PR + issue templates
```

Not deployed (excluded via `.vercelignore`):

- `uploads/`, `scraps/`, `debug/` — design references, not production.
- `ios-frame.jsx`, `portfolio.js`, `styles.css` — stale prototype artifacts kept in history; do not link from any served page.

`index.html` was authored as `vv.html` in the original Claude Design handoff; treat the rename as final. **All cross-page links use `index.html#anchor`** — never `vv.html`.

---

## 5. Code quality — the bar

A senior reviewer reads every diff. The following will be rejected on sight:

### Always

- Comments that restate what the code already says.
- New abstractions wrapping a single call site.
- `var`, `==`/`!=`, `let` where `const` works, `any`, `as` casts that bypass typechecking.
- Unused imports, unused variables, dead branches, "just in case" try/catch with no recovery.
- Inline styles in HTML when an existing utility class or a small CSS rule fits.
- Magic numbers without naming context.
- A new dependency added for a one-liner that `fetch` or a native API solves.
- Backwards-compat shims for code paths that don't exist yet.
- Generated/scaffolded boilerplate left in place.

### HTML

- Semantic elements first (`<header>`, `<nav>`, `<main>`, `<section>`, `<article>`, `<aside>`, `<footer>`). `<div>` is the last resort.
- Every interactive control is keyboard-reachable with a visible focus state and an accessible name. Buttons-that-look-like-buttons are `<button type="button">`, not styled `<a>`. Links navigate; buttons act.
- Every `<img>` has `alt` (`alt=""` is correct for purely decorative; never omit the attribute).
- Headings are strictly hierarchical (`h1` → `h2` → `h3`); never skip levels for visual sizing — change the CSS instead.
- Forms have one `<label>` per control and `name` attributes that match the API contract in `api/inquiry.ts`.
- One `<h1>` per page; the page `<title>` aligns with it.

### CSS (`vv.css`)

- Design tokens are defined exactly once in `:root`. New colors/spacing/typography start by checking the existing tokens — if a token covers it, use it; if not, add a token, don't hardcode.
- BEM-style names: `.block__element--modifier`. Don't introduce a parallel naming convention.
- Mobile-first; layer up with `@media (min-width: …)`. Avoid `!important` outside of utility resets.
- Motion respects `@media (prefers-reduced-motion: reduce)`. Anything that auto-plays pauses for users who opt out.
- Property order within a rule: layout → box model → typography → color → effects → motion. Consistent enough that diffs read cleanly.

### JavaScript (browser, vanilla)

- Each interactive feature is its own IIFE inside the page's bottom `<script>` block. Match the existing pattern in `index.html`.
- `addEventListener` only — never inline `onclick=`/`onsubmit=`. The legacy fake submit handler in the original prototype has been removed; do not reintroduce it.
- Feature-detect; bail early when a target node is missing (`if (!el) return;`).
- `IntersectionObserver` for scroll-reveal, `requestAnimationFrame` for motion. No `setInterval` on layout-affecting work; `setInterval` is only acceptable for slow polling (e.g. clock tick).
- No global variables. No leaks into `window`.

### TypeScript (`api/`)

- `strict: true`. No `any`. No `as` casts except to narrow a runtime-validated `unknown`.
- Validate every external input at the boundary with **Zod** (`InquirySchema.parse(req.body)`). Malformed requests get an explicit `400` with a machine-readable error code — never throw raw.
- Errors are typed and logged with enough context to debug from Vercel logs alone. Never log just a stack.
- Side effects (network, env reads, persistence) live at the function edges; validation and business logic in the middle stay pure and testable in isolation.
- **Never log PII** (full names, email addresses, message bodies) at `info`. Hash, redact, or omit.

---

## 6. Security

This site accepts user input via a contact form. That alone earns the full checklist.

- **Headers** are set in `vercel.json`:
  - `Content-Security-Policy` — explicit allowlist; no `*`, no `unsafe-inline` outside of styles already audited.
  - `Strict-Transport-Security: max-age=63072000; includeSubDomains; preload`
  - `X-Frame-Options: DENY`
  - `X-Content-Type-Options: nosniff`
  - `Referrer-Policy: strict-origin-when-cross-origin`
  - `Permissions-Policy: camera=(), microphone=(), geolocation=(), interest-cohort=()`
  - When you add a new external script, font, or image origin, **update CSP** — don't widen with wildcards.
- **Form abuse defense** in `api/inquiry.ts`:
  - Hidden honeypot field (`website`); a non-empty value silently rejects.
  - In-memory token-bucket rate limit per client IP (per function instance).
  - Field length caps enforced by Zod (`name` ≤ 200, `email` ≤ 200, `message` ≤ 5000).
  - Failed submissions return `200` with no body — don't leak the rejection reason to bots.
- **Secrets** never enter git. `.env.example` lists every required key with empty values. Real values live in Vercel project settings (`Settings → Environment Variables`). The function reads `process.env.RESEND_API_KEY` and `process.env.INQUIRY_TO_EMAIL` at runtime and degrades to console-log mode when unset, so PR previews keep working.
- **Dependencies** stay minimal. Each entry in `package.json` is a supply-chain risk. Dependabot is enabled; respond to its PRs within a week. Run `npm audit` before any release.
- **No third-party scripts** (analytics, chat widgets, marketing pixels) without explicit approval. Google Fonts is the one pre-approved exception.

If you discover a vulnerability while working, stop the unrelated task and disclose to the user immediately. See `SECURITY.md` for the public disclosure path.

---

## 7. Performance & SEO

- **Budget** (must hold on every page change):
  - Total transfer < 200 KB on the homepage (excluding webfonts).
  - LCP < 2.0 s on simulated Fast 3G (Lighthouse).
  - CLS < 0.05.
  - TBT < 150 ms.
- **Images:** `loading="lazy"` on everything below the fold; explicit `width` and `height` to prevent layout shift; AVIF or WebP if you regenerate them. A 2 MB PNG never ships.
- **Fonts:** Poppins, Manrope, JetBrains Mono are preconnected and preloaded already. Don't add more families.
- **SEO surface** on every public page: `<title>`, `<meta name="description">`, Open Graph, Twitter card, canonical, JSON-LD `Organization` and `WebSite` (or `Article` on essays). When you create a new page, copy the head block from a sibling and update `sitemap.xml`.

---

## 8. Accessibility (WCAG 2.2 AA — non-negotiable)

- Color contrast ≥ 4.5:1 for body text, ≥ 3:1 for UI components and large text. The tokens already pass — don't override at the component level.
- Every focusable element shows a visible `:focus-visible` style. Don't disable focus outlines without replacing them.
- Modals/overlays trap focus, restore focus on close, dismiss on `Escape`. Pattern reference: the `fold-overlay` IIFE in `index.html`.
- All animation honors `prefers-reduced-motion: reduce`.
- Form errors are announced to screen readers (`aria-live="polite"` region beside the submit button).
- Test with the keyboard before claiming done. If you can't tab to it, it doesn't exist.

---

## 9. Common commands

```bash
npm install              # one-time setup
npm run dev              # vercel dev — local preview at http://localhost:3000 with API routes
npm run preview          # static preview without API (fast visual check)
npm run typecheck        # tsc --noEmit on api/
npm run format           # prettier --write across the repo
npm run format:check     # prettier --check (used in CI)
npm run lint             # typecheck + format:check
npm run deploy:preview   # vercel (creates a preview deploy)
npm run deploy:prod      # vercel --prod (use only when shipping)
```

Production deploy is automatic on push to `main` via the Vercel ↔ GitHub integration. Branch pushes get preview URLs. Don't deploy from your laptop unless GitHub Actions is broken.

To exercise the contact form end-to-end locally: copy `.env.example` to `.env`, fill in `RESEND_API_KEY` and `INQUIRY_TO_EMAIL`, run `npm run dev`. Without those values, the API logs the inquiry to the terminal and returns success — the front end behaves identically.

---

## 10. Form / API contract

`POST /api/inquiry` is the only API in the project.

**Request body** (JSON, validated by Zod):

```ts
{
  name: string,           // 1..200 chars
  email: string,          // valid email, ≤ 200 chars
  type?: string,          // one of the chip values, optional
  budget?: string,        // chip value, optional
  timeline?: string,      // chip value, optional
  message?: string,       // ≤ 5000 chars
  website?: string        // honeypot — must be empty
}
```

**Responses:**

- `200 { ok: true }` — accepted (whether email actually sent or fell back to log mode).
- `400 { error: "<code>" }` — validation failure; codes are stable and machine-readable.
- `429 { error: "rate_limited" }` — rate limit tripped.
- `200 (no body)` — silent reject (honeypot tripped or other anti-bot signal).

When you change the schema, update both the TS type, the front-end form (input names, validation), and this section.

---

## 11. Pre-flight checklist (don't say "done" until each is true)

1. **Visual** — Loaded in a real browser (Chrome and Safari at minimum) at 360 / 768 / 1280 / 1920 px widths. The prism animation rotates. The fold overlay opens and closes. No console errors. No layout shifts.
2. **Lint clean** — `npm run lint` passes.
3. **Type clean** — `npm run typecheck` passes (when `api/` was touched).
4. **Format clean** — `npm run format:check` passes.
5. **Links** — Every `href` you added or moved still resolves, including cross-folder anchors (`../index.html#contact` etc.).
6. **A11y** — Tab through any new interactive element. Voice the accessible name out loud — does it match the visible label?
7. **Lighthouse** — ≥ 95 on Performance / Accessibility / Best Practices / SEO for any page you changed (Vercel preview or local Chrome devtools).
8. **Diff review** — Re-read your own diff in full. Cut anything that isn't load-bearing. If a comment can be deleted without confusing a future reader, delete it.
9. **Report** — 2–3 sentences: what changed, what was verified, what's still open. No emoji, no triumphant prose.

If any item fails, the task is in progress, not done. Say so honestly.

---

## 12. When to ask vs. when to proceed

**Proceed without asking** when the change is:

- A bug fix with a clear root cause and a reproducible failure.
- A copy or typo edit where intent is obvious.
- A pure refactor that preserves all behavior and is mechanical.
- A pattern application — the existing repo already shows you exactly how.

**Stop and ask** when:

- The user's instruction conflicts with a rule in this file. (User wins, but flag it.)
- A change adds a runtime dependency.
- A change touches CSP, HSTS, or any other security header.
- A change alters a public URL, a redirect, or anything in `sitemap.xml`.
- Two reasonable interpretations exist and you can't pick the right one from context.
- A scope expansion is tempting (refactor while you're in there). Default: don't.

A clarifying question costs ~30 seconds. An unwanted rebuild costs hours.

---

## 13. Anti-patterns to refuse politely

- **"Add Tailwind to make this faster."** No. Hand-written CSS with tokens is the design system.
- **"Port to Next.js."** Not in scope without an explicit, separate engagement. Static is a feature.
- **"Add Sentry / GA / HubSpot / Intercom."** Each third-party script is a privacy + perf decision. Bring it up first.
- **"Auto-fix the whole repo with Prettier in one commit."** Format on save, fine. A repo-wide formatting commit is review-hostile and gets bundled with substantive changes only.
- **"Run `git push --force` because the history is messy."** No. Open a PR, rebase locally, or accept the messy history.
- **"Skip the pre-flight because it's a small change."** Small changes break production exactly as well as big ones.

---

## 14. Reporting style

When the task is complete, report in 2–3 plain sentences:

> Replaced the inline `onsubmit` in `index.html` with a fetch to `/api/inquiry`, added the matching Zod-validated handler, and verified the form succeeds in `npm run dev` with and without `RESEND_API_KEY` set. Lint / typecheck / format all clean. No outstanding items.

That's the model. No headers, no emoji, no celebration. State of the world before, state of the world after, what was checked, what's open.

---

When in doubt, read this file again. The senior reviewer is reading over your shoulder.
