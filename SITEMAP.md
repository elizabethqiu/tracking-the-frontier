# Sitemap

The homepage carries the thesis. Everything else is one click away.

```
trackingthefrontier.com
├── /                        Home: the thesis
│   ├── Hero                 "To pace the frontier, you have to be close to it."
│   ├── From years to weeks  4 headline stats (orders of magnitude) + zoomable release-cadence chart
│   ├── Vitals               6 indicators with sparklines
│   ├── Go deeper            One line + one live number per section page
│   ├── From the blog        Latest 2 posts
│   └── Monthly digest       Email signup
│
├── /trends.html             Trends (interactive: presets, drag-to-zoom, ⌘/Ctrl-scroll, ← →, double-click reset)
│   ├── Training compute     540 notable models, frontier trend line, record line (Epoch AI)
│   ├── Agent task length    METR 50% time horizon per model, SOTA line, 95% CI in Researcher mode
│   ├── Cost to train        Frontier models' estimated training cost (Epoch AI)
│   ├── Release cadence      Days between flagship releases
│   └── Out in the world     Small charts: driverless rides, ChatGPT users, incidents, state AI laws
│
├── /for-you.html            What's in it for you
│   ├── Everyday uses        10 applications, each "What you get" / "The catch" (filter by area, region)
│   ├── Field notes          Paired hope / caution stories from around the world
│   └── What you can do      Try this today / Protect yourself
│
├── /map.html                The frontier map
│   ├── Fields               8 fields: stage, momentum, latest notable event
│   └── Leaving the screen   Physical-world AI by maturity (demo → at scale)
│
├── /safety.html             Safety & governance
│   ├── Before release       Lab practices grid (FLI AI Safety Index, Summer 2026)
│   ├── Incidents            Documented incidents per year
│   └── New rules            Policy tracker
│
├── /research.html           Research
│   ├── From the conferences Award papers (filter by venue) + conference calendar
│   └── From university labs Lab releases (filter by lab) + labs we follow
│
├── /timeline.html           Every logged event: by date or by field, filterable, with sources
│
├── /blog/                   Blog index
│   └── introducing-tracking-the-frontier.html   Launch announcement
│
├── /about.html              Why this exists, how we work, glossary
├── /sources.html            Every source by trust tier + "Cite this site" (APA / BibTeX)
├── /privacy.html            Privacy policy
└── /terms.html              Terms of use (content under CC BY 4.0)
```

## On every page

- **Announcement bar** links to the launch post (`meta.announcement` in `data.js`).
- **Header**: page nav, **Plain / Researcher** switch, light/dark toggle. Both choices persist across pages.
- **"How to read this" / "Methods"** fold-outs under section headings (`sectionNotes`).
- **Sources on this page**: numbered list of everything cited on that page, generated automatically.
- **Footer**: all pages plus About, Sources, Privacy, Terms.

## Adding a page

1. Copy any thin page (e.g. `map.html`) and set `<body data-page="…" data-root="">` (`data-root="../"` inside `blog/`).
2. Add containers with the IDs a renderer in `app.js` looks for; renderers skip missing containers.
3. Add it to `NAV` in `app.js` if it belongs in the header.
4. Add it to this file.
