# Viral Ventures — Web

Public marketing site for **Viral Ventures LLC**, a one-person studio building polished iOS apps, web apps, and AI prototypes.

- Live: https://viral-ventures-llc.com
- Stack: hand-written HTML / CSS / vanilla JS, one TypeScript serverless function
- Hosted on: [Vercel](https://vercel.com)

## Why this exists

The site is the studio's storefront — it has to look, feel, and behave like the work it advertises. Every change is held to a senior-engineer bar (see [`CLAUDE.md`](./CLAUDE.md) for the full standards doc).

## Architecture

Static-first. No SSR framework, no client router, no bundler. Pages are served as plain HTML; one Vercel serverless function handles the contact form. That's it.

```
/
├── index.html            ← Viral Ventures studio (homepage)
├── jw.html               ← Alternate "Justin Williams" personal portfolio (kept; not linked from main site)
├── 404.html              ← Custom 404
├── privacy.html, terms.html
├── products/             ← Per-product case studies (Promptomize, ProEstimate, CarCampro)
├── writing/              ← Long-form essays
├── vv.css                ← Site stylesheet
├── assets/               ← Logos, screenshots
├── api/
│   └── inquiry.ts        ← Vercel serverless: contact form handler (Zod-validated, Resend-backed)
├── vercel.json           ← Routing, security headers, function config
├── tsconfig.json         ← TypeScript (scope: api/)
├── package.json
└── CLAUDE.md             ← Working agreement for AI / human contributors
```

## Quickstart

Requires Node.js 20+ (see [`.nvmrc`](./.nvmrc)).

```bash
nvm use                    # picks up .nvmrc → Node 20
npm install                # installs deps + sets up husky pre-commit hook

cp .env.example .env       # local env (gitignored)
# fill in RESEND_API_KEY etc., or leave blank to log inquiries to console

npm run dev                # starts vercel dev at http://localhost:3000
```

Open http://localhost:3000 — the homepage renders, the contact form posts to `/api/inquiry`. Without `RESEND_API_KEY` set, submissions land in the terminal log and the UI shows the success state.

## Scripts

| Command                | Purpose                                                  |
| ---------------------- | -------------------------------------------------------- |
| `npm run dev`          | Local dev server with API routes (`vercel dev`)          |
| `npm run preview`      | Create a Vercel preview deploy from CLI                  |
| `npm run deploy`       | Production deploy (`vercel --prod`) — usually not needed |
| `npm run typecheck`    | `tsc --noEmit` over `api/`                               |
| `npm run format`       | `prettier --write .`                                     |
| `npm run format:check` | `prettier --check .` (CI mode)                           |
| `npm run lint`         | `typecheck` + `format:check`                             |

A pre-commit hook runs `lint-staged` (Prettier on staged files) via Husky.

## Deployment

Production deploys are automatic on push to `main` via the Vercel ↔ GitHub integration. Branch pushes get preview URLs.

Required environment variables (set in Vercel project settings → Environment Variables):

| Name                 | Required | Purpose                                                                                   |
| -------------------- | -------- | ----------------------------------------------------------------------------------------- |
| `RESEND_API_KEY`     | optional | When set, `/api/inquiry` sends real email via Resend. When unset, it logs and 200s.       |
| `INQUIRY_TO_EMAIL`   | optional | Recipient address. Default: `hello@viral-ventures-llc.com`.                               |
| `INQUIRY_FROM_EMAIL` | optional | Verified sender for Resend. Default: `Viral Ventures <inquiries@viral-ventures-llc.com>`. |

## Security

- Strict response headers (CSP, HSTS, `X-Frame-Options`, `Referrer-Policy`, `Permissions-Policy`) configured in [`vercel.json`](./vercel.json).
- Contact API has a hidden honeypot field, per-IP token-bucket rate limit, and Zod-validated bounded inputs.
- Secrets live only in Vercel env vars; never in the repo.
- Vulnerability disclosures: [`SECURITY.md`](./SECURITY.md).

## Contributing

See [`CONTRIBUTING.md`](./CONTRIBUTING.md) for dev setup, branching, and PR rules. The standards bar is described in [`CLAUDE.md`](./CLAUDE.md) and applies whether the contributor is human or AI.

## License

Proprietary — all rights reserved. See [`LICENSE`](./LICENSE).
