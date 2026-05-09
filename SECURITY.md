# Security Policy

## Reporting a vulnerability

If you find a security issue in this repository or in the deployed site at
`https://viral-ventures-llc.com`, please report it privately. Do not open a public
GitHub issue.

**Email:** `security@viral-ventures-llc.com` (preferred) or `hello@viral-ventures-llc.com`

Please include:

1. A description of the issue and its impact.
2. Reproduction steps — minimum input to demonstrate the bug.
3. Affected URL, endpoint, or commit hash if known.
4. Your name / handle if you'd like credit in the fix's release notes.

We will acknowledge receipt within **2 business days** and aim to provide an
initial assessment within **5 business days**. We commit to keeping you updated
through resolution.

## Scope

In scope:

- The deployed site at `viral-ventures-llc.com` and any subdomain.
- The `/api/inquiry` serverless endpoint.
- Source code in this repository.

Out of scope:

- Third-party services we depend on (Vercel, Resend, Google Fonts) — report
  those directly to the vendor. We will coordinate where helpful.
- Issues that require physical access, social engineering, or stolen
  credentials.
- Reports generated solely by automated scanners with no demonstrated impact
  (e.g. "the site does not set X-XSS-Protection" — that header is deprecated).

## Safe harbor

We will not pursue legal action against researchers who:

- Make a good-faith effort to avoid privacy violations, service disruption,
  or destruction of data.
- Limit testing to the systems listed in scope above.
- Give us a reasonable time window to remediate before public disclosure
  (typically 90 days; we'll negotiate if more is needed).

## Supported versions

This is a single-tenant marketing site. Only the deployed `main` branch is
supported. Older deployments are not maintained.

## Hardening summary

For context on what's already in place:

- Strict response headers (CSP, HSTS preload, `X-Frame-Options: DENY`,
  `Referrer-Policy`, `Permissions-Policy`) configured in `vercel.json`.
- Contact API: Zod-validated bounded inputs, hidden honeypot field, per-IP
  rate limit, no PII at info-level logs.
- Secrets only in Vercel environment variables; `.env` is gitignored and
  `.env.example` ships empty values.
- Dependabot watches `package.json` and the GitHub Actions workflows; updates
  are reviewed within one week of opening.
