# TrendScope — Research radar

TrendScope is a lightweight, mobile-friendly tool for researching recent search topics, organizing research ideas and testing which problems are worth investigating. It does not predict or guarantee earnings.

## Run locally

Requires Python 3 for a local server, and Node.js 20+ for tests. There are no runtime JavaScript packages or build steps.

```sh
python3 -m http.server 8000
# Open http://localhost:8000
node --test tests/core.test.mjs
```

## What the dashboard provides

- An **India-wide current feed** supplied by the project's existing Google Trends RSS proxy: `https://trendscope-api.jameelbasha001.workers.dev/api/trends?geo=IN`. The proxy is an external dependency, not included in this frontend repository. The feed is not an exhaustive ranking or an API for historical search volumes.
- Clearly separated example ideas, category/platform filters, topic search and direct Google Trends/YouTube research links. The region selector affects only the research link, not the feed.
- A locally stored watchlist with CSV export, including source labels. No accounts or synchronization.
- A lightweight installable web app shell. The shell can load offline after its first successful visit, but live data is never represented as current when unavailable.

Traffic is an approximate source-provided value. Suggested research approaches are deterministic topic-category heuristics, not validated opportunities or financial recommendations. No earnings forecasts are provided. Investigate demand and respect platform terms, privacy and intellectual property.

## Contribution and maintenance

Use the GitHub issue tracker for reproducible bugs or ideas. Please include steps, expected and actual behavior, browser, and whether you were in the live or example view. Do not attach credentials or private customer data.

An optional browser smoke test is in `tests/browser_smoke.py` (requires Python Playwright and a Chromium browser; see [CONTRIBUTING.md](CONTRIBUTING.md)).

Changes should preserve the distinction between sourced data and examples, run the unit tests, and verify the dashboard on narrow and wide screens. See [CONTRIBUTING.md](CONTRIBUTING.md).

## Publish with GitHub Pages

1. In repository **Settings → Pages**, choose **GitHub Actions** as the source.
2. Push tested changes to `main` or trigger the deployment workflow manually.
3. Check the Actions tab and verify that the published URL loads and its live feed reports the correct source. The workflow runs tests before uploading frontend files only.

## Structure

- `index.html`, `styles.css` — responsive dashboard
- `src/core.mjs` — feed validation, filters, links, safe CSV and watchlist logic
- `src/app.mjs` — rendering and browser interactions
- `manifest.json`, `sw.js`, `assets/icon.svg` — offline shell
- `tests/core.test.mjs` — dependency-free unit tests
- `.github/workflows/pages.yml` — gated Pages deployment

## License

The newly implemented TrendScope v0.2 frontend, tests, and documentation in this release are available under the [MIT License](LICENSE). This license is limited to the newly written material in v0.2; it makes no claim over code in earlier repository revisions, third-party services or data, or the separately hosted trend-feed proxy. Those are subject to their own rights and terms. GitHub Actions referenced in the workflow are not bundled with this project.
