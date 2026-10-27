# Tracking the Frontier

Static site for trackingthefrontier.com. No build step, no dependencies: open `index.html` in a browser.

## Files

| File | What it is |
| --- | --- |
| `index.html`, `trends.html`, `for-you.html`, `map.html`, `safety.html`, `research.html`, `timeline.html`, `about.html`, `sources.html`, `privacy.html`, `terms.html`, `blog/` | Thin pages: page heading plus empty containers. See [SITEMAP.md](SITEMAP.md) |
| `data.js` | **All content**: numbers, events, papers, stories, sources |
| `data/series.js` | Generated chart data (Epoch AI compute/cost, METR horizons). Don't edit by hand |
| `scripts/pull.py` | Downloads the datasets and regenerates `data/series.js` (stdlib Python) |
| `app.js` | Shared header/footer, and a renderer for each section (runs only if the section is on the page) |
| `styles.css` | Design tokens (light + dark) and layout |
| `SOURCES.md` | Editorial standards, trust tiers, sources we pull from, planned ingestion pipeline |
| `SITEMAP.md` | Page structure and how to add a page |

## Updating content

Edit `data.js` and refresh. To refresh the Trends charts, run `python3 scripts/pull.py` (it can be scheduled, e.g. a daily GitHub Action).

- **Reading levels.** Most items have `plain` and `expert` text; the **Plain / Researcher** switch shows one. In markup, add `lv-plain` or `lv-expert` to anything that should appear in only one mode.
- **Citations.** Add `cite: ["sourceId"]` to any item and define the source once in `sources` (`publisher`, `title`, `url`, `tier`, `date`), or pass an inline object. Each page numbers its citations and lists them at the bottom; `sources.html` lists every source on the site.
- **Timeline** (`changelog`): `date`, `domain` (a `domains[].id`), `type` (an `eventTypes[].id`), `significance` (3 = major), `text`, `cite`. Each field's "latest" line on the map comes from here.
- **Release cadence** (`pace.releases`): flagship models with `date`, `lab`, `model`, `cite`; `label: true` prints the name on the chart.
- **Conferences**: dates are `YYYY-MM-DD` or `"TBA"`; `deadline` can also be `"passed"`. Countdowns use today's date.
- **Safety grid** (`safety.practices`) reports the Future of Life Institute's assessment; update it when FLI publishes a new edition.

## Data status (Oct 26, 2026)

Figures, events, papers, stories and policies were researched and checked against sources fetched on or before Oct 26, 2026. Known soft spots:
- A few 2026 release dates (Claude Opus 4.7, Opus 5, GPT-6 Sol, GPT-6.1 Sol) come only from Epoch AI's dataset.
- Some big outlets blocked automated fetching, so a few events cite syndicated copies or law-firm summaries instead.
- The frontier-map stages and "Leaving the screen" placements are editorial judgements, not sourced data.
- Glossary and plain/expert field descriptions are our own writing.

## Before launch

- Fill the placeholders in `privacy.html` and `terms.html`: legal entity, postal address, jurisdiction, email provider, host, log retention.
- Connect the digest form to an email provider and set up the `hello@` and `privacy@` mailboxes.
- Consider self-hosting the font, so visitors' IP addresses aren't sent to Google (see the privacy policy).

## Deploying and auto-updating

`.github/workflows/update-and-deploy.yml` does both:
- **Daily at 06:17 UTC** (or manually from the Actions tab) it runs `scripts/pull.py`. If Epoch AI or METR published new data, it commits `data/series.js`.
- **On every push to `main`** and after each refresh, it publishes the public files to GitHub Pages.

One-time setup: push to GitHub, then Settings → Pages → Source: **GitHub Actions**, and add `trackingthefrontier.com` as the custom domain (point your DNS at GitHub Pages).

Only the Trends charts update automatically. Everything in `data.js` (vitals, events, stories, policy) is edited by a person on purpose: see the review rules in `SOURCES.md`.
