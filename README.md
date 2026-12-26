# Is It Goosemas? 🪿🎄

A static site that tells you whether it's Goosemas, Goosemas Eve, or neither. Live at <https://goosemas.quuux.org>.

Before Goosemas it shows a live countdown; during Goosemas it celebrates; afterwards it counts down to next year.

All times are US Eastern (`America/New_York`), whatever the visitor's timezone.

- **Goosemas Eve 2026:** Dec 10
- **Goosemas 2026:** Dec 11 – 12

Each day runs midnight to midnight Eastern. Dates live in the `GOOSEMAS` table at the top of `app.js`. Years not listed reuse the same month and day.

## Run locally

No build step or dependencies. Serve the repo root and open the page:

```sh
python3 -m http.server 8000   # then visit http://localhost:8000
```

## Testing other dates

Add `?now=` to the URL to start the clock at any moment. Include the offset (`-05:00` is Eastern in December):

- `?now=2026-12-01T12:00-05:00` shows "not yet" plus a countdown
- `?now=2026-12-10T23:59:50-05:00` shows Goosemas Eve, flipping to Goosemas 10 seconds later
- `?now=2026-12-11T21:00-05:00` shows Goosemas
- `?now=2026-12-20T12:00-05:00` shows "has passed" plus a countdown to next year

## Deploy

Every push to `main` deploys to GitHub Pages via `.github/workflows/pages.yml`. Only `index.html`, `style.css` and `app.js` are published; the `dev-build` placeholder is replaced with the commit SHA for cache-busting and the footer build stamp.

## Changelog

Notable changes are recorded by hand in [`CHANGELOG.md`](CHANGELOG.md), grouped by date.

## License

Licensed under the GNU General Public License v3.0 or later. See [LICENSE](LICENSE).
