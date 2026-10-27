# Sources & editorial standards

This file covers what Tracking the Frontier pulls from, how much each source is trusted, and the rules that decide whether a claim reaches the site. It applies to everything in `data.js`: vitals, the frontier map, applications, field notes, papers, the log and the policy tracker.

> **Status:** the site is static today, so content is entered by hand in `data.js`. The pipeline under [How we pull](#how-we-pull) is the plan for automating collection. Confirm every feed or API endpoint when the fetcher is built. URLs below are homepages unless marked otherwise.

---

## 1. Principles

1. **Primary sources first.** We cite the dataset, filing, paper or official statement itself. A news article tells us where to look; it isn't the evidence.
2. **Every claim gets a label.** The site's data-quality labels map directly to source types:
   - `measured`: direct observation from official data or a regulator (e.g. crash reports, statute databases)
   - `estimated`: modelled by an independent research organisation (e.g. training compute estimates)
   - `self-reported`: claims by the company or lab that benefits from them
3. **Two independent sources** for anything in the log or field notes that isn't from a primary document. "Independent" means not repeating each other or the same press release.
4. **Interested parties are quoted, not trusted.** AI labs, vendors and advocacy groups are primary sources for *what they say*, never for an independent judgement of their own work. This applies to every lab equally.
5. **Balance by design, not by false equivalence.** Field notes pair hope with caution, but each story must stand on its own evidence. We never weaken a well-supported finding to make it look balanced.
6. **Global by default.** Every update cycle should actively seek sources from outside North America and Europe (see [Global coverage](#global-coverage)).
7. **Corrections are public.** We fix errors in place, add a dated note to the log, and never silently edit.

---

## 2. Trust tiers

| Tier | What it is | How we use it | Label |
| --- | --- | --- | --- |
| **T1: Primary data** | Government and regulator data, statutes, court records, trial registries, peer-reviewed papers, official datasets | Can stand alone | `measured` |
| **T2: Independent research** | Non-profit and academic evaluators and research orgs with published methods | Can stand alone for estimates; note the method | `estimated` |
| **T3: Quality journalism** | Outlets with a public corrections policy, named editors, and a record of original reporting | Leads, context, eyewitness reporting. Needs T1/T2 backing or a second T3 outlet for factual claims | — |
| **T4: Specialist commentary** | Newsletters, expert blogs, podcasts | Leads and interpretation only. Never the sole source for a fact | — |
| **Interested party** | AI labs, vendors, industry groups, advocacy orgs (any side) | Primary for their own claims and announcements only | `self-reported` |
| **Preprints** | arXiv and similar, not yet peer reviewed | Fine for the research digest; say "preprint" in Researcher mode; don't headline unreplicated results | — |

### Never used as a source

- Content farms, AI-generated news aggregators, and SEO "AI news" sites
- Social media posts as the *sole* source (fine as a lead, or when the post *is* the primary statement, e.g. an official account announcing something)
- Rewritten press releases presented as reporting
- Outlets with no corrections policy or no named editorial staff
- Leaderboards without a published methodology
- State-controlled media, except as a primary source for that government's own official position, labelled as such

---

## 3. Sources by section

### Vitals & frontier map: capability and compute

| Source | Tier | Used for | Access |
| --- | --- | --- | --- |
| [Epoch AI](https://epoch.ai/data) | T2 | Training compute, model database, hardware trends | Downloadable datasets (CSV) |
| [METR](https://metr.org) | T2 | Agent task time-horizon, autonomy evaluations | Reports |
| [Stanford AI Index](https://hai.stanford.edu/ai-index) | T2 | Annual cross-cutting indicators, adoption, public opinion | Annual report + data |
| [Our World in Data: AI](https://ourworldindata.org/artificial-intelligence) | T2 | Long-run charts, cleaned public datasets | Downloadable data |
| [Stanford CRFM HELM](https://crfm.stanford.edu/helm/) | T2 | Standardised model evaluations | Public results |
| [LMArena](https://lmarena.ai) | T2 | Human-preference rankings (note: preference ≠ capability) | Public leaderboard |
| Benchmark maintainers (SWE-bench, OSWorld, GPQA, FrontierMath, etc.) | T2 | Specific benchmark results | Project sites / repos |
| Lab model cards & system cards | Interested | What a model was tested on and claims to do | Lab sites |

### What's in it for you: applications and field notes

| Source | Tier | Used for | Access |
| --- | --- | --- | --- |
| [Rest of World](https://restofworld.org) | T3 | AI deployment and impact outside the US and Europe; a core source for field notes | RSS |
| [Reuters](https://www.reuters.com/technology/artificial-intelligence/) | T3 | Wire reporting, global | Web |
| [Associated Press](https://apnews.com/hub/artificial-intelligence) | T3 | Wire reporting, global | Web |
| [BBC News: Technology](https://www.bbc.com/news/technology) | T3 | Global reporting, multilingual services | RSS |
| [Financial Times](https://www.ft.com/artificial-intelligence) | T3 | Business, labour and economic impact | Paywalled |
| [The Economist](https://www.economist.com/science-and-technology) | T3 | Analysis, economic impact | Paywalled |
| [MIT Technology Review](https://www.technologyreview.com/topic/artificial-intelligence/) | T3 | Applied AI, health and climate deployments | RSS |
| [IEEE Spectrum](https://spectrum.ieee.org/topic/artificial-intelligence/) | T3 | Engineering-grounded reporting, robotics | RSS |
| [Nature News](https://www.nature.com/news) | T3 | Science and health applications | RSS |
| [J-PAL](https://www.povertyactionlab.org) / [IPA](https://poverty-action.org) | T1/T2 | RCT evidence on development, education and agriculture applications | Evaluations database |
| [WHO: Digital health & AI](https://www.who.int/health-topics/digital-health) | T1 | Global health guidance and deployment | Publications |
| [World Bank: Digital development](https://www.worldbank.org/en/topic/digitaldevelopment) | T1/T2 | Deployment in low- and middle-income countries | Reports + data |

### Leaving the screen: physical-world deployment

| Source | Tier | Used for | Access |
| --- | --- | --- | --- |
| [NHTSA Standing General Order crash reports](https://www.nhtsa.gov/laws-regulations/standing-general-order-crash-reporting) | T1 | AV/ADAS crash data (US) | Downloadable CSV |
| [California DMV: Autonomous vehicles](https://www.dmv.ca.gov/portal/vehicle-industry-services/autonomous-vehicles/) | T1 | Permits, collision and disengagement reports | Downloadable reports |
| [California CPUC: AV programs](https://www.cpuc.ca.gov/regulatory-services/licensing/transportation-licensing-and-analysis-branch/autonomous-vehicle-programs) | T1 | Robotaxi passenger service data | Quarterly reports |
| [FDA: AI-enabled medical devices list](https://www.fda.gov/medical-devices/software-medical-device-samd/artificial-intelligence-enabled-medical-devices) | T1 | Cleared medical AI devices | Downloadable list |
| [ClinicalTrials.gov](https://clinicaltrials.gov) | T1 | AI-designed drugs and AI devices in trials | API |
| [International Federation of Robotics](https://ifr.org) | T2 | Industrial and service robot installations | Annual report (partly paywalled) |
| Operator safety disclosures (e.g. robotaxi safety hubs) | Interested | Miles driven, self-reported safety comparisons | Operator sites |

### Safety & governance

| Source | Tier | Used for | Access |
| --- | --- | --- | --- |
| [AI Incident Database](https://incidentdatabase.ai) | T2 | Incident counts and case details | Public database / snapshots |
| [OECD AI Incidents Monitor](https://oecd.ai/en/incidents) | T2 | Global incident tracking from news | Public dashboard |
| [OECD.AI Policy Observatory](https://oecd.ai) | T1/T2 | National AI policies, cross-country | Public database |
| [EU AI Office](https://digital-strategy.ec.europa.eu/en/policies/ai-office) / [EUR-Lex](https://eur-lex.europa.eu) | T1 | EU AI Act implementation, official texts | Official |
| [UK AI Security Institute](https://www.aisi.gov.uk) | T1 | Pre-deployment evaluations, research | Official |
| [US CAISI (NIST)](https://www.nist.gov/caisi) | T1 | US standards and evaluations | Official |
| [International AI Safety Report](https://internationalaisafetyreport.org) | T2 | Expert scientific consensus on risks | Report |
| [IAPP: Global AI law tracker](https://iapp.org/resources/article/global-ai-legislation-tracker/) | T2 | Legislation status worldwide | Web |
| National legislature and gazette sites | T1 | Bill text and status for the policy tracker | Official |
| Lab safety frameworks and system cards | Interested | The practices matrix: what each lab *publicly commits to* | Lab sites |

### Research digest: conferences and labs

| Source | Tier | Used for | Access |
| --- | --- | --- | --- |
| [arXiv](https://arxiv.org) (cs.AI, cs.LG, cs.CL, cs.CV, cs.RO, cs.CY) | Preprint | New papers | API + RSS (`rss.arxiv.org/rss/cs.AI`, etc.) |
| [OpenReview](https://openreview.net) | T1 | ICLR, NeurIPS and other papers, reviews, decisions | API |
| Conference proceedings (NeurIPS, ICML, ICLR, CVPR, ICCV, CoRL, RSS, ICRA, IROS, ACL, EMNLP, AAAI, FAccT, IASEAI) | T1 | Orals, awards, accepted papers | Proceedings sites (see `conferences` in `data.js`) |
| [Semantic Scholar](https://www.semanticscholar.org) | T2 | Metadata, citations, author lookup | API |
| [Hugging Face Papers](https://huggingface.co/papers) | T4 | Community signal on what's getting attention (a lead, not a quality filter) | Web |
| University lab blogs (see `labs` in `data.js`) | T1 | Lab research releases | RSS where available |

### Specialist newsletters: leads only (T4)

Good for spotting stories and for informed interpretation. Always trace back to the primary source before publishing. Disclose authors' affiliations where relevant.

| Source | Focus |
| --- | --- |
| [Import AI](https://importai.substack.com) | Weekly research roundup (author co-founded an AI lab) |
| [AI Safety Newsletter (CAIS)](https://newsletter.safe.ai) | Safety and policy |
| [Transformer](https://www.transformernews.ai) | AI policy and safety news |
| [ChinAI](https://chinai.substack.com) | Translations of Chinese AI discourse |
| [Interconnects](https://www.interconnects.ai) | Post-training, open models (author works at an AI research institute) |
| [Epoch: Gradient Updates](https://epoch.ai/gradient-updates) | Quantitative trends commentary |

---

## 4. Global coverage

Each monthly issue should include at least one item from each of **Africa, Asia, Latin America and the Middle East**, not only the US, Europe and China. Places to look:

- **Rest of World**: primary beat is technology outside the West
- **Regional wires and outlets** (all T3, verify the corrections policy before adding): e.g. *Nikkei Asia*, *The Hindu*, *TechCabal* (Africa), *Folha de S.Paulo* (Brazil), *El País* (Spanish-language)
- **Multilateral bodies**: WHO, World Bank, UNESCO, ITU *AI for Good*, African Union
- **Development evaluators**: J-PAL, IPA, 3ie: the best source of RCT evidence for applications in lower-income countries

Add regional sources to this file as they're vetted, with tier and language.

---

## 5. How we pull

**Live today:** `scripts/pull.py` downloads Epoch AI's Notable AI Models CSV and METR's Time Horizon results and writes `data/series.js`, which feeds the Trends charts. Everything else is still entered by hand in `data.js`.

Planned pipeline. A machine collects; **a human approves before anything is published.**

```
 sources (this file → sources.json)
        │  scheduled job (e.g. GitHub Actions, daily)
        ▼
 fetch: RSS / APIs / dataset downloads
        │  dedupe (URL + title similarity), tag section + domain
        ▼
 ingest/queue.json — candidate items with source tier attached
        │  optional: LLM drafts plain + expert summaries, flags claims needing a 2nd source
        ▼
 editor review — check primary source, apply 2-source rule, set quality label, write `evidence`
        │
        ▼
 data.js (or data/*.json) → commit → static site redeploys
```

- **Datasets** (Epoch, NHTSA, CA DMV, FDA list, AI Incident Database) update the **vitals** on a schedule. These numbers can be mostly automated, because they come straight from T1/T2 data.
- **News and feeds** only ever produce *candidates* for the log and field notes. Nothing from T3/T4 is published automatically.
- **LLM-drafted summaries are drafts.** An editor checks every number against the primary source.

---

## 6. Adding or removing a source

To propose a source, add a row in the right table with its tier and a one-line reason. Before accepting it, check:

- [ ] Public corrections policy, and named editors or authors
- [ ] Original reporting or data, not aggregation
- [ ] Ownership and funding are clear; conflicts of interest noted in the table
- [ ] Track record: spot-check 3 past claims against primary sources

A source is downgraded or removed after a pattern of uncorrected errors, undisclosed conflicts, or AI-generated content passed off as reporting. Record changes in the site log.
