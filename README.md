# Is It Goosemas? 🪿🎄

A static site that tells you whether it's Goosemas, Goosemas Eve, or neither, with a live countdown.

- **Goosemas Eve 2026:** Dec 10
- **Goosemas 2026:** Dec 11 – 12

Dates live in the `GOOSEMAS` table at the top of `app.js`. Years not listed reuse the same month and day.

## Testing other dates

Add `?now=` to the URL to start the clock at any local time:

- `?now=2026-12-01T12:00` shows "not yet" plus a countdown
- `?now=2026-12-10T20:00` shows Goosemas Eve
- `?now=2026-12-11T12:00` shows Goosemas
- `?now=2026-12-20T12:00` shows "has passed" plus a countdown to next year

## Deploy

Every push to `main` deploys to GitHub Pages via `.github/workflows/pages.yml`.
