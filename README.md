# Is It Goosemas? 🪿🎄

A static site that tells you whether it's Goosemas, Goosemas Eve, or neither, with a live countdown.

All times are US Eastern (`America/New_York`), whatever the visitor's timezone.

- **Goosemas Eve 2026:** from midnight Dec 10 until Goosemas starts
- **Goosemas 2026:** Dec 11 at 7:30 PM through the end of Dec 12

Dates and the start time live in the `GOOSEMAS` table at the top of `app.js`. Years not listed reuse the same month, day and start time.

## Testing other dates

Add `?now=` to the URL to start the clock at any moment. Include the offset (`-05:00` is Eastern in December):

- `?now=2026-12-01T12:00-05:00` shows "not yet" plus a countdown
- `?now=2026-12-11T19:29:50-05:00` shows Goosemas Eve, flipping to Goosemas 10 seconds later
- `?now=2026-12-11T21:00-05:00` shows Goosemas
- `?now=2026-12-20T12:00-05:00` shows "has passed" plus a countdown to next year

## Deploy

Every push to `main` deploys to GitHub Pages via `.github/workflows/pages.yml`.
