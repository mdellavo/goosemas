# AGENTS.md

Guidance for coding agents working in this repo.

## What this is

"Is It Goosemas?", a single-page static site (plain HTML/CSS/vanilla JS, no framework, no dependencies, no build tool) served by GitHub Pages at https://goosemas.quuux.org.

## Layout

- `index.html`: markup, inline SVG goose, footer with `dev-build` placeholder
- `app.js`: all logic in one IIFE: Eastern-time date math, state (`before` / `eve` / `goosemas` / `after`), countdown, calendar, decorations (snow, lights, flock, confetti, aftermath)
- `style.css`: styles, keyed off `body.state-*` and `.celebrate` classes
- `.github/workflows/pages.yml`: deploys to Pages on push to `main`
- `CHANGELOG.md`: hand-maintained, date-based changelog

## Commands

- Run locally: `python3 -m http.server 8000`, open http://localhost:8000
- Syntax check: `node --check app.js`
- There are no tests, linter or package manager. Don't add any without being asked.

## Conventions

- Keep it dependency-free: no npm, bundlers or frameworks. Google Fonts is the only external resource.
- All times are `America/New_York`; build instants with `et()` and read wall-clock parts with `etParts()`. Never use the visitor's local timezone for Goosemas logic.
- Goosemas dates are configured only in the `GOOSEMAS` / `DEFAULT` tables at the top of `app.js`.
- Respect `prefers-reduced-motion` for new animations (see `reduceMotion`).
- Decorative elements get `aria-hidden="true"`.
- Commit messages: short imperative subject describing the visible change.

## Verifying a change

1. `node --check app.js`
2. Serve locally and check each state with `?now=` (examples in README.md): before, Eve, Goosemas, after, and the Eve-to-Goosemas flip.
3. Check a narrow mobile width too (iOS Safari has bitten this site before).

## Deploy and safety

- Pushing to `main` deploys to production immediately. Work on a branch and open a PR.
- If you add a new site file, add it to the `cp` line in `pages.yml` or it won't be published.
- Leave the GitHub Pages / custom-domain settings alone.
- For notable changes, add a bullet under today's date (`## YYYY-MM-DD`, newest first) in `CHANGELOG.md`: a plain past-tense sentence, no commit hash.
- Never commit secrets, credentials, or editor/OS cruft (`*.swp`, `.DS_Store`; see `.gitignore`).
