/* Tracking the Frontier — renders every page from window.TTF (data.js). No build step.
 * Each page is a thin HTML file: <body data-page="…" data-root="">. The shared header,
 * footer and per-page source list are injected here; each section renders only if its
 * container exists on the current page. */
(function () {
  const D = window.TTF;
  const $ = (sel) => document.querySelector(sel);
  const has = (sel) => !!document.querySelector(sel);
  const root = document.documentElement;
  const ROOT = document.body.dataset.root || "";
  const PAGE = document.body.dataset.page || "";

  const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const store = {
    get: (k) => { try { return localStorage.getItem(k); } catch (e) { return null; } },
    set: (k, v) => { try { localStorage.setItem(k, v); } catch (e) {} },
  };
  const domainName = Object.fromEntries(D.domains.map((d) => [d.id, d.name]));
  const fmtDate = (iso, opts = { month: "short", day: "numeric", year: "numeric" }) =>
    new Date(iso + "T00:00:00").toLocaleDateString("en-US", opts);
  const today = new Date(); today.setHours(0, 0, 0, 0);
  const daysUntil = (iso) => Math.round((new Date(iso + "T00:00:00") - today) / 864e5);
  const isDate = (v) => /^\d{4}-\d{2}-\d{2}$/.test(v || "");

  // Both reading levels are rendered; CSS shows one based on :root[data-level].
  const levels = (o) => `<span class="lv-plain">${esc(o.plain)}</span><span class="lv-expert">${esc(o.expert)}</span>`;

  /* ---------- Citations ---------- */
  // cite([...]) → [1][2] superscripts, numbered per page in order of first appearance.
  // Entries are registry ids (D.sources) or inline {publisher, title, url, tier} objects.
  const refs = [], refIndex = new Map();
  const srcOf = (c) => (typeof c === "string" ? D.sources[c] : c);
  const keyOf = (c) => (typeof c === "string" ? c : c.url + "|" + c.title);
  function cite(list) {
    if (!list || !list.length) return "";
    const nums = list.map((c) => {
      const src = srcOf(c);
      if (!src) return null;
      const key = keyOf(c);
      if (!refIndex.has(key)) { refs.push(src); refIndex.set(key, refs.length); }
      return refIndex.get(key);
    }).filter(Boolean);
    return `<sup class="cite">${nums.map((n) => `<a href="#ref-${n}" aria-label="Source ${n}">${n}</a>`).join("")}</sup>`;
  }
  const refItem = (r, id) => `
    <li${id ? ` id="${id}"` : ""}>
      <span class="ref-tier">${esc(r.tier || "—")}</span>
      <span><b>${esc(r.publisher)}.</b> ${r.url && r.url !== "#" ? `<a href="${esc(r.url)}" target="_blank" rel="noopener">${esc(r.title)}</a>` : esc(r.title)}${r.date ? ` <span class="muted">(${esc(r.date)})</span>` : ""}</span>
    </li>`;

  /* ---------- Shell: announcement, header, footer ---------- */
  const NAV = [
    ["trends", "Trends", "trends.html"],
    ["for-you", "For you", "for-you.html"],
    ["map", "Map", "map.html"],
    ["safety", "Safety", "safety.html"],
    ["research", "Research", "research.html"],
    ["timeline", "Timeline", "timeline.html"],
    ["blog", "Blog", "blog/index.html"],
  ];
  const mark = `<svg viewBox="0 0 32 32" aria-hidden="true"><path d="M2 26 C10 25 16 20 20 12 S27 4 30 4"/></svg>`;
  $("#shell-top").outerHTML = `
    ${D.meta.announcement ? `<a class="announce" href="${ROOT}${esc(D.meta.announcement.href)}"><span class="announce-dot" aria-hidden="true"></span>${esc(D.meta.announcement.text)}<span class="announce-cta">Read the announcement →</span></a>` : ""}
    <header class="site-header">
      <div class="wrap header-inner">
        <a class="brand" href="${ROOT}index.html" aria-label="Tracking the Frontier, home">${mark}<span>Tracking the Frontier</span></a>
        <div class="controls">
          <div class="level-toggle" role="group" aria-label="Reading level">
            <button type="button" data-set-level="plain">Plain</button>
            <button type="button" data-set-level="expert">Researcher</button>
          </div>
          <button type="button" class="icon-btn" id="theme-btn" aria-label="Toggle dark mode"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z"/></svg></button>
        </div>
        <nav class="site-nav" aria-label="Pages">
          ${NAV.map(([id, label, href]) => `<a href="${ROOT}${href}"${PAGE === id ? ' aria-current="page"' : ""}>${label}</a>`).join("")}
        </nav>
      </div>
    </header>`;

  /* ---------- Section notes: folded "How to read this" / "Methods" ---------- */
  Object.entries(D.sectionNotes || {}).forEach(([id, n]) => {
    const head = document.querySelector(`#${id} .section-head`);
    if (!head) return;
    head.insertAdjacentHTML("beforeend", `<details class="howto">
      <summary><span class="lv-plain">How to read this</span><span class="lv-expert">Methods</span></summary>
      <p class="lv-plain">${esc(n.plain)}</p><p class="lv-expert">${esc(n.expert)}</p>
    </details>`);
  });

  /* ---------- Shared bits ---------- */
  function chipRow(el, options, current, onPick, label = (o) => o) {
    el.innerHTML = options.map((o) => `<button type="button" class="chip" data-v="${esc(o)}" aria-pressed="${o === current}">${esc(label(o))}</button>`).join("");
    el.onclick = (e) => {
      const b = e.target.closest(".chip"); if (!b) return;
      el.querySelectorAll(".chip").forEach((c) => c.setAttribute("aria-pressed", c === b));
      onPick(b.dataset.v);
    };
  }
  function sparkline(values, w = 240, h = 34) {
    const min = Math.min(...values), max = Math.max(...values), span = max - min || 1;
    const pts = values.map((v, i) => [(i / (values.length - 1)) * (w - 6) + 3, h - 4 - ((v - min) / span) * (h - 8)]);
    const line = pts.map((p, i) => (i ? "L" : "M") + p[0].toFixed(1) + " " + p[1].toFixed(1)).join(" ");
    const [lx, ly] = pts.at(-1);
    return `<svg class="spark" viewBox="0 0 ${w} ${h}" preserveAspectRatio="none" aria-hidden="true"><path class="line" d="${line}" vector-effect="non-scaling-stroke"/><circle cx="${lx}" cy="${ly}" r="3"/></svg>`;
  }
  function placeTip(tip, evt) {
    const box = tip.parentElement.getBoundingClientRect();
    tip.hidden = false;
    const x = Math.min(evt.clientX - box.left + 14, box.width - tip.offsetWidth - 8);
    tip.style.transform = `translate(${Math.max(8, x)}px, ${Math.max(8, evt.clientY - box.top - tip.offsetHeight - 12)}px)`;
  }
  const onResize = (el, fn) => { let t; new ResizeObserver(() => { clearTimeout(t); t = setTimeout(fn, 120); }).observe(el); };
  const humanDays = (d) => (d >= 365 ? `${(d / 365).toFixed(1).replace(/\.0$/, "")} years` : d >= 60 ? `${Math.round(d / 30.4)} months` : d >= 14 ? `${Math.round(d / 7)} weeks` : `${d} day${d === 1 ? "" : "s"}`);

  /* ---------- Zoomable time chart ----------
   * zoomChart(figure, cfg) renders controls + an SVG plot into `figure` (position: relative).
   * cfg: points [{x: ms, y, cls, label, r, lo, hi, ...}], lines [{pts: [{x, y}], cls}],
   *      yLog, yDomain [lo, hi] (fixed) or auto-fit to visible data, yTicks(lo, hi) -> [[v, label]],
   *      stems, whiskers, height, xStart, xEnd (ms), tip(p) -> html, legend html, aria.
   * Zoom: presets, drag across the plot to zoom to a range, ⌘/Ctrl + scroll or pinch, ← → to pan, double-click to reset. */
  const DAYMS = 864e5, YEARMS = 365.25 * DAYMS;
  const ms = (iso) => new Date((iso.length === 4 ? iso + "-07-01" : iso) + "T00:00:00").getTime();
  const pow10Ticks = (lo, hi, fmt) => {
    const out = [];
    for (let e = Math.floor(Math.log10(lo)); e <= Math.ceil(Math.log10(hi)); e++) { const v = 10 ** e; if (v >= lo && v <= hi) out.push([v, fmt(v, e)]); }
    if (out.length > 7) return out.filter((_, i) => i % 2 === (out.length % 2 ? 0 : 1));
    return out;
  };
  const supExp = (e) => String(e).replace(/-/g, "⁻").replace(/\d/g, (d) => "⁰¹²³⁴⁵⁶⁷⁸⁹"[d]);
  function zoomChart(fig, cfg) {
    const full = [cfg.xStart, cfg.xEnd];
    let dom = cfg.initialYears ? [full[1] - cfg.initialYears * YEARMS, full[1]] : [...full];
    const presets = cfg.presets || [["All", 0], ["5 yrs", 5], ["2 yrs", 2], ["1 yr", 1]];
    fig.classList.add("zc");
    fig.innerHTML = `
      <div class="zc-controls">
        <div class="zc-presets" role="group" aria-label="Time range">${presets.map(([l, y]) => `<button type="button" data-years="${y}" aria-pressed="${y === (cfg.initialYears || 0)}">${l}</button>`).join("")}</div>
        <div class="zc-nav"><button type="button" data-pan="-1" aria-label="Pan earlier">←</button><button type="button" data-pan="1" aria-label="Pan later">→</button></div>
        <span class="zc-range" aria-live="polite"></span>
        <span class="zc-hint">Drag across the chart to zoom · double-click to reset</span>
      </div>
      <div class="chart-wrap zc-plot" tabindex="0" aria-label="${esc(cfg.aria || "Chart")}. Use plus and minus to zoom, arrow keys to pan."></div>
      <div class="chart-tip" role="status" hidden></div>
      ${cfg.legend ? `<p class="chart-legend">${cfg.legend}</p>` : ""}`;
    const plot = fig.querySelector(".zc-plot"), tip = fig.querySelector(".chart-tip"), rangeEl = fig.querySelector(".zc-range");
    let geo = null; // last render geometry for hit-testing
    const clamp = (a, b) => {
      const span = Math.min(Math.max(b - a, 60 * DAYMS), full[1] - full[0]);
      let s = Math.max(full[0], Math.min(a, full[1] - span));
      return [s, s + span];
    };
    const setDom = (a, b) => {
      dom = clamp(a, b);
      fig.querySelectorAll("[data-years]").forEach((btn) => {
        const y = +btn.dataset.years, want = y ? [full[1] - y * YEARMS, full[1]] : full;
        btn.setAttribute("aria-pressed", Math.abs(want[0] - dom[0]) < DAYMS * 2 && Math.abs(want[1] - dom[1]) < DAYMS * 2);
      });
      render();
    };
    const zoomAt = (cx, factor) => { const span = (dom[1] - dom[0]) * factor; const t = (cx - dom[0]) / (dom[1] - dom[0]); setDom(cx - span * t, cx - span * t + span); };

    function render() {
      const W = plot.clientWidth || 800, H = cfg.height || 300, pl = cfg.padLeft || 58, pr = 16, pt = 14, pb = 28;
      const vis = cfg.points.filter((p) => p.x >= dom[0] && p.x <= dom[1]);
      let lo, hi;
      if (cfg.yDomain) [lo, hi] = cfg.yDomain;
      else {
        const ys = vis.flatMap((p) => [p.y, cfg.whiskers && p.lo, cfg.whiskers && p.hi].filter((v) => v > 0));
        (cfg.lines || []).forEach((l) => l.pts.forEach((q) => { if (q.x >= dom[0] && q.x <= dom[1]) ys.push(q.y); }));
        if (!ys.length) ys.push(1, 10);
        lo = Math.min(...ys); hi = Math.max(...ys);
        if (cfg.yLog) { lo /= 2; hi *= 2; } else { const pad = (hi - lo) * 0.1 || 1; lo = Math.max(0, lo - pad); hi += pad; }
      }
      const x = (v) => pl + ((v - dom[0]) / (dom[1] - dom[0])) * (W - pl - pr);
      const y = cfg.yLog
        ? (v) => pt + (H - pt - pb) * (1 - Math.log(Math.max(v, lo) / lo) / Math.log(hi / lo))
        : (v) => pt + (H - pt - pb) * (1 - (v - lo) / (hi - lo));
      let svg = `<defs><clipPath id="${cfg.id}-clip"><rect x="${pl}" y="0" width="${W - pl - pr + 8}" height="${H - pb + 6}"/></clipPath></defs>`;
      (cfg.yTicks ? cfg.yTicks(lo, hi) : []).forEach(([v, label]) => {
        svg += `<line class="grid-line" x1="${pl}" x2="${W - pr}" y1="${y(v)}" y2="${y(v)}"/><text class="tick" x="${pl - 8}" y="${y(v) + 4}" text-anchor="end">${label}</text>`;
      });
      // x ticks: years when zoomed out, months when zoomed in
      const spanY = (dom[1] - dom[0]) / YEARMS;
      const d0 = new Date(dom[0]), d1 = new Date(dom[1]);
      if (spanY > 2.5) {
        const step = spanY > 14 ? 4 : spanY > 7 ? 2 : 1;
        for (let yr = d0.getFullYear() + 1; yr <= d1.getFullYear(); yr++) if (yr % step === 0) svg += `<text class="tick" x="${x(new Date(yr, 0, 1).getTime())}" y="${H - 8}" text-anchor="middle">${yr}</text>`;
      } else {
        const step = spanY > 1.4 ? 3 : spanY > 0.6 ? 2 : 1;
        for (let t0 = new Date(d0.getFullYear(), d0.getMonth() + 1, 1); t0 <= d1; t0 = new Date(t0.getFullYear(), t0.getMonth() + step, 1)) {
          const label = t0.getMonth() === 0 || step >= 3 && t0.getMonth() < step ? `${t0.toLocaleDateString("en-US", { month: "short" })} ’${String(t0.getFullYear()).slice(2)}` : t0.toLocaleDateString("en-US", { month: "short" });
          svg += `<text class="tick" x="${x(t0.getTime())}" y="${H - 8}" text-anchor="middle">${label}</text>`;
        }
      }
      svg += `<g clip-path="url(#${cfg.id}-clip)">`;
      (cfg.lines || []).forEach((l) => {
        const pts = l.pts.map((q) => `${x(q.x).toFixed(1)},${y(q.y).toFixed(1)}`).join(" ");
        svg += `<polyline class="${l.cls}" points="${pts}"/>`;
      });
      const hits = [];
      vis.forEach((p) => {
        const cx = x(p.x), cy = y(p.y);
        if (cfg.stems) svg += `<line class="stem ${p.cls}" x1="${cx}" x2="${cx}" y1="${y(lo)}" y2="${cy}"/>`;
        if (cfg.whiskers && p.lo && p.hi) svg += `<line class="whisker lv-expert" x1="${cx}" x2="${cx}" y1="${y(p.lo)}" y2="${y(p.hi)}"/>`;
        svg += `<circle class="dot ${p.cls}" cx="${cx.toFixed(1)}" cy="${cy.toFixed(1)}" r="${p.r || 4}"/>`;
        hits.push([cx, cy, p]);
      });
      // Label as many flagged points as fit without overlapping, highest first.
      const placed = [];
      vis.filter((p) => p.label).sort((a, b) => b.y - a.y).forEach((p) => {
        if (placed.length >= (cfg.maxLabels || 10)) return;
        const cx = x(p.x), cy = y(p.y) - 8, w = String(p.label).length * 6.6 + 8, right = cx > W - w - 24;
        const x0 = right ? cx - 8 - w : cx + 8;
        if (placed.some((b) => x0 < b.x1 && x0 + w > b.x0 && Math.abs(cy - b.y) < 15)) return;
        placed.push({ x0, x1: x0 + w, y: cy });
        svg += `<text class="val" x="${right ? cx - 8 : cx + 8}" y="${cy}" text-anchor="${right ? "end" : "start"}">${esc(p.label)}</text>`;
      });
      svg += `</g><rect class="zc-brush" x="0" y="${pt}" width="0" height="${H - pt - pb}" hidden/>`;
      plot.innerHTML = `<svg width="${W}" height="${H}" role="img" aria-label="${esc(cfg.aria || "")}">${svg}</svg>`;
      geo = { W, H, pl, pr, pt, pb, hits, x, inv: (px) => dom[0] + ((px - pl) / (W - pl - pr)) * (dom[1] - dom[0]) };
      const fmtR = (t) => new Date(t).toLocaleDateString("en-US", { month: "short", year: "numeric" });
      rangeEl.textContent = `${fmtR(dom[0])} – ${fmtR(dom[1])} · ${vis.length} shown`;
    }

    // Interaction
    let drag = null;
    const local = (e) => { const r = plot.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
    plot.addEventListener("pointerdown", (e) => {
      if (e.button !== 0) return;
      const [px] = local(e);
      if (!geo || px < geo.pl) return;
      drag = { x0: px, x1: px };
      plot.setPointerCapture(e.pointerId);
    });
    plot.addEventListener("pointermove", (e) => {
      if (!geo) return;
      const [px, py] = local(e);
      if (drag) {
        drag.x1 = Math.max(geo.pl, Math.min(px, geo.W - geo.pr));
        const b = plot.querySelector(".zc-brush");
        b.hidden = false; b.setAttribute("x", Math.min(drag.x0, drag.x1)); b.setAttribute("width", Math.abs(drag.x1 - drag.x0));
        tip.hidden = true;
        return;
      }
      let best = null, bd = 18 * 18;
      geo.hits.forEach(([hx, hy, p]) => { const d = (hx - px) ** 2 + (hy - py) ** 2; if (d < bd) { bd = d; best = p; } });
      if (best) { tip.innerHTML = cfg.tip(best); placeTip(tip, e); plot.style.cursor = "pointer"; }
      else { tip.hidden = true; plot.style.cursor = "crosshair"; }
    });
    const endDrag = () => {
      if (!drag) return;
      const { x0, x1 } = drag; drag = null;
      if (Math.abs(x1 - x0) > 10) setDom(geo.inv(Math.min(x0, x1)), geo.inv(Math.max(x0, x1)));
      else { const b = plot.querySelector(".zc-brush"); if (b) b.hidden = true; }
    };
    plot.addEventListener("pointerup", endDrag);
    plot.addEventListener("pointercancel", () => { drag = null; render(); });
    plot.addEventListener("pointerleave", () => { if (!drag) tip.hidden = true; });
    plot.addEventListener("dblclick", () => setDom(...full));
    plot.addEventListener("wheel", (e) => {
      if (!(e.ctrlKey || e.metaKey) || !geo) return; // plain scroll keeps scrolling the page
      e.preventDefault();
      zoomAt(geo.inv(local(e)[0]), e.deltaY > 0 ? 1.25 : 0.8);
    }, { passive: false });
    plot.addEventListener("keydown", (e) => {
      const mid = (dom[0] + dom[1]) / 2, span = dom[1] - dom[0];
      if (e.key === "+" || e.key === "=") zoomAt(mid, 0.7);
      else if (e.key === "-") zoomAt(mid, 1.4);
      else if (e.key === "ArrowLeft") setDom(dom[0] - span * 0.25, dom[1] - span * 0.25);
      else if (e.key === "ArrowRight") setDom(dom[0] + span * 0.25, dom[1] + span * 0.25);
      else if (e.key === "0" || e.key === "Escape") setDom(...full);
      else return;
      e.preventDefault();
    });
    fig.querySelectorAll("[data-years]").forEach((b) => b.addEventListener("click", () => { const yv = +b.dataset.years; setDom(yv ? full[1] - yv * YEARMS : full[0], full[1]); }));
    fig.querySelectorAll("[data-pan]").forEach((b) => b.addEventListener("click", () => { const span = dom[1] - dom[0], d = +b.dataset.pan * span * 0.4; setDom(dom[0] + d, dom[1] + d); }));
    render();
    onResize(plot, render);
    return { set: (a, b) => setDom(a, b), render, update: (pts) => { cfg.points = pts; render(); } };
  }

  /* Release cadence: days since the previous flagship (any lab), log scale. Used on home and Trends. */
  function releaseChart(fig) {
    const P = D.pace;
    const LABS = P.labs;
    const labSlot = (lab) => { const i = LABS.indexOf(lab); return i === -1 ? "lab-other" : `lab-${i + 1}`; };
    const rel = [...P.releases].sort((a, b) => a.date.localeCompare(b.date));
    rel.forEach((r, i) => { r.gap = i ? Math.max(1, Math.round((ms(r.date) - ms(rel[i - 1].date)) / DAYMS)) : null; r.prev = i ? rel[i - 1] : null; });
    const pts = rel.filter((r) => r.gap).map((r) => ({ x: ms(r.date), y: r.gap, cls: labSlot(r.lab), label: r.label ? r.model : "", r: 5, rel: r }));
    zoomChart(fig, {
      id: "rel", points: pts, stems: true, yLog: true, yDomain: [1, 1500], height: 300, padLeft: 66,
      xStart: ms(rel[0].date) - 60 * DAYMS, xEnd: ms(D.meta.updated) + 30 * DAYMS,
      yTicks: () => [[1, "1 day"], [7, "1 week"], [30, "1 month"], [91, "3 months"], [365, "1 year"], [1095, "3 years"]],
      aria: "Days between successive frontier model releases on a log scale",
      tip: (p) => `<p class="tip-title">${esc(p.rel.model)}</p><p class="tip-total">${esc(p.rel.lab)} · ${fmtDate(p.rel.date)}</p><p class="tip-hint">${humanDays(p.rel.gap)} after ${esc(p.rel.prev.model)}</p>`,
      legend: [...LABS, "Other"].map((l, i) => `<span><i class="sw lab-bg-${i < LABS.length ? i + 1 : "other"}"></i>${esc(l)}</span>`).join(""),
    });
    return rel;
  }

  /* ---------- Pace: orders of magnitude + release cadence ---------- */
  if (has("#pace-stats")) {
    const P = D.pace;
    $("#pace-stats").innerHTML = P.stats.map((st) => `
      <div class="pace-stat">
        <p class="pace-value">${esc(st.value)}</p>
        <p class="pace-label">${esc(st.label)}${cite(st.cite)}</p>
        <p class="pace-desc">${levels(st)}</p>
      </div>`).join("");

    const rel = releaseChart($("#pace-fig"));
    const DAY = DAYMS, t = ms;
    const gaps = rel.filter((r) => r.gap);
    const median = (xs) => { const s = [...xs].sort((a, b) => a - b); return s.length ? s[Math.floor((s.length - 1) / 2)] : 0; };
    const C = P.compare, find = (m) => rel.find((r) => r.model === m);
    if (C && find(C.from) && find(C.to)) {
      const early = Math.round((t(find(C.to).date) - t(find(C.from).date)) / DAY);
      const recent = median(gaps.filter((r) => r.date.startsWith(String(C.year))).map((r) => r.gap));
      $("#pace-meta").textContent = `${C.from} to ${C.to}: ${humanDays(early)}. In ${C.year}, a new flagship every ${humanDays(recent)} (median).`;
    }
    if (P.note) $("#pace-note").innerHTML = esc(P.note) + cite(P.cite);
  }

  /* ---------- Vitals ---------- */
  if (has("#vitals-grid")) {
    const fmtNum = (n) => (Math.abs(n) >= 100 ? Math.round(n) : +n.toPrecision(2));
    $("#vitals-grid").innerHTML = D.vitals.map((v) => {
      const sign = v.delta.trim()[0];
      const dir = sign === "+" ? "up" : sign === "-" || sign === "−" ? "down" : "flat";
      const tone = v.good === "neutral" || dir === "flat" ? "" : dir === v.good ? "is-good" : "is-bad";
      return `<article class="vital" title="${esc(v.why || v.plain)}">
        <p class="vital-label">${esc(v.label)}${v.quality ? ` <span class="quality q-${v.quality} lv-expert">${esc(v.quality)}</span>` : ""}</p>
        <p class="vital-row"><span class="vital-value">${esc(v.value)}</span> <span class="vital-unit">${esc(v.unit)}</span></p>
        <p class="vital-delta ${tone}">${esc(v.delta)}</p>
        ${v.spark.length > 1 ? `${sparkline(v.spark)}<p class="spark-range lv-expert">n=${v.spark.length} · ${fmtNum(Math.min(...v.spark))}–${fmtNum(Math.max(...v.spark))}</p>` : ""}
        <p class="vital-desc">${levels(v)}${cite(v.cite)}</p>
        ${v.method ? `<p class="vital-method lv-expert">${esc(v.method)}</p>` : ""}
      </article>`;
    }).join("");
  }

  /* ---------- Explore (home): one line + one live number per page ---------- */
  if (has("#explore")) {
    const conf = [...D.conferences].filter((c) => isDate(c.deadline) && daysUntil(c.deadline) >= 0).sort((a, b) => a.deadline.localeCompare(b.deadline))[0];
    const P = D.safety.practices, fwIdx = P.rows.findIndex((r) => /framework/i.test(r.practice));
    const fw = fwIdx >= 0 ? P.rows[fwIdx].cells.filter((c) => c === "yes").length : null;
    const regions = new Set(D.stories.map((s) => s.region)).size;
    const items = [
      ["trends.html", "Trends", window.TTF_SERIES ? `${window.TTF_SERIES.compute.length} models charted` : "Charts", "Training compute, cost and agent task length over time. Zoom in on any period."],
      ["for-you.html", "For you", `${D.applications.length} everyday uses`, "What AI can do for you today, each paired with its catch. Plus stories of hope and caution from " + regions + " regions."],
      ["map.html", "The map", `${D.domains.length} fields`, "Where each field sits between the lab and everyday life, and what's leaving the screen."],
      ["safety.html", "Safety", fw !== null ? `${fw} of ${P.columns.length} developers` : "Safety", "publish a safety framework, per an independent assessment. Plus incidents and new laws."],
      ["research.html", "Research", conf ? `${conf.short} deadline in ${daysUntil(conf.deadline)} days` : `${D.papers.length} papers`, `Award-winning papers explained twice, and the calendar for ${D.conferences.length} conferences.`],
      ["timeline.html", "Timeline", `${D.changelog.length} events`, "Every release, deployment, law and incident we've logged, by month or by field."],
    ];
    $("#explore").innerHTML = items.map(([href, title, big, text]) => `
      <a class="explore-item" href="${ROOT}${href}">
        <span class="explore-title">${title}</span>
        <span class="explore-big">${esc(big)}</span>
        <span class="explore-text">${esc(text)}</span>
        <span class="explore-go" aria-hidden="true">→</span>
      </a>`).join("");
  }

  /* ---------- Blog ---------- */
  if (has("#post-list")) {
    const limit = +($("#post-list").dataset.limit || 0) || D.posts.length;
    $("#post-list").innerHTML = D.posts.slice(0, limit).map((p) => `
      <a class="post" href="${ROOT}${esc(p.href)}">
        <span class="post-meta">${esc(p.kind)} · ${fmtDate(p.date)}</span>
        <span class="post-title">${esc(p.title)}</span>
        <span class="post-sum">${esc(p.summary)}</span>
      </a>`).join("");
  }

  /* ---------- Frontier map (table) ---------- */
  if (has("#domain-table")) {
    const STAGES = ["Research", "Demo", "Pilot", "Deployed", "Everyday"];
    const MOMENTUM = { accelerating: "Accelerating", steady: "Steady", slowing: "Slowing" };
    const latest = (domain) => [...D.changelog].filter((x) => x.domain === domain && x.significance >= 2).sort((a, b) => b.date.localeCompare(a.date))[0];
    $("#domain-table").innerHTML = D.domains.map((d) => {
      const e = latest(d.id);
      return `<article class="domain-row">
        <div class="domain-name">
          <h3>${esc(d.name)}</h3>
          <p class="domain-stage"><span class="track" aria-hidden="true">${STAGES.map((_, i) => `<i class="${i < d.stage ? "on" : i === d.stage ? "now" : ""}"></i>`).join("")}</span>${STAGES[d.stage]} · <span class="momentum ${d.momentum}">${MOMENTUM[d.momentum]}</span></p>
        </div>
        <div class="domain-body">
          <p>${levels(d)}</p>
          ${d.you ? `<p class="domain-you lv-plain">${esc(d.you)}</p>` : ""}
          <p class="domain-facts lv-expert">${d.benchmarks ? `<b>Benchmarks</b> ${d.benchmarks.map(esc).join(", ")}. ` : ""}${d.open ? `<b>Open problems</b> ${d.open.map(esc).join(", ")}. ` : ""}${d.venues ? `<b>Venues</b> ${d.venues.map(esc).join(", ")}.` : ""}</p>
        </div>
        <div class="domain-latest">${e ? `<span class="muted">${fmtDate(e.date)}</span> ${esc(e.text)}${cite(e.cite)}` : `<span class="muted">Nothing logged yet.</span>`}</div>
      </article>`;
    }).join("");
  }

  /* ---------- Leaving the screen ---------- */
  if (has("#pipeline")) {
    const LANES = [
      ["demo", "Demo", "Shown working, not yet in real use"],
      ["pilot", "Pilot", "Limited real-world trials"],
      ["commercial", "Commercial", "Paying customers, limited areas"],
      ["scale", "At scale", "Widespread, routine use"],
    ];
    $("#pipeline").innerHTML = LANES.map(([id, name, desc]) => {
      const items = D.physical.filter((p) => p.stage === id);
      return `<div class="lane">
        <h3>${name} <span class="muted">${items.length}</span></h3>
        <p class="lane-desc">${desc}</p>
        <ul>${items.map((p) => `<li>${esc(p.name)}<span class="lv-plain">${esc(p.where || "")}</span><span class="lv-expert">Evidence: ${esc(p.evidence || "—")}</span></li>`).join("")}</ul>
      </div>`;
    }).join("");
  }

  /* ---------- What's in it for you ---------- */
  if (has("#app-list")) {
    const areaName = Object.fromEntries(D.appAreas.map((a) => [a.id, a.name]));
    const APP_STATUS = { now: "Available now", rolling: "Rolling out", limited: "Limited", emerging: "Emerging" };
    let appArea = "all", appRegion = "All";
    const inRegion = (regions) => appRegion === "All" || regions.includes("Global") || regions.includes(appRegion);
    const inArea = (a) => appArea === "all" || a === appArea;
    const render = () => {
      const apps = D.applications.filter((a) => inArea(a.area) && inRegion(a.regions));
      $("#app-list").innerHTML = apps.length ? apps.map((a) => `
        <article class="app">
          <div class="app-head">
            <h3>${esc(a.name)}</h3>
            <p class="app-meta"><span class="app-status st-${a.status}">${APP_STATUS[a.status] || ""}</span> · ${esc(areaName[a.area] || a.area)} · ${esc(a.regions.join(", "))}</p>
          </div>
          <p class="app-gain"><b>What you get</b>${esc(a.gain)}</p>
          <p class="app-catch"><b>The catch</b>${esc(a.catch)}${cite(a.cite)}</p>
          <p class="app-evidence lv-expert"><span class="quality ev-${a.evidence}">${esc(a.evidence)}</span> ${esc(a.expert)}</p>
        </article>`).join("") : `<p class="empty">Nothing tracked for this combination yet.</p>`;

      const stories = D.stories.filter((s) => inArea(s.area) && inRegion([s.region]));
      const hope = stories.filter((s) => s.tone === "hope").length, caution = stories.length - hope;
      $("#story-balance").innerHTML = stories.length ? `<span class="balance-bar" aria-hidden="true"><i class="b-hope" style="flex:${hope}"></i><i class="b-caution" style="flex:${caution}"></i></span>${hope} hopeful, ${caution} cautionary` : "";
      $("#story-list").innerHTML = stories.length ? stories.map((s) => `
        <article class="story tone-${s.tone}">
          <p class="story-top"><span class="tone-label">${s.tone === "hope" ? "Hope" : "Caution"}</span> ${esc(s.place)}, ${fmtDate(s.date + "-01", { month: "short", year: "numeric" })}</p>
          <h3>${esc(s.title)}</h3>
          <p class="story-body">${esc(s.body)}</p>
          <p class="story-evidence">${esc(s.evidence)}${cite(s.cite)}</p>
        </article>`).join("") : `<p class="empty">No field notes from here yet.</p>`;
    };
    chipRow($("#app-area-chips"), ["all", ...D.appAreas.map((a) => a.id)], appArea, (v) => { appArea = v; render(); }, (o) => (o === "all" ? "Everything" : areaName[o]));
    chipRow($("#app-region-chips"), ["All", ...D.appRegions], appRegion, (v) => { appRegion = v; render(); }, (o) => (o === "All" ? "Anywhere" : o));
    render();
    $("#tips-use").innerHTML = D.tips.filter((t) => t.kind === "use").map((t) => `<li>${esc(t.text)}</li>`).join("");
    $("#tips-protect").innerHTML = D.tips.filter((t) => t.kind === "protect").map((t) => `<li>${esc(t.text)}</li>`).join("");
  }

  /* ---------- Safety ---------- */
  if (has("#practice-table")) {
    const P = D.safety.practices;
    const STATUS_LABEL = { yes: "Yes", partial: "Partial", no: "No", unknown: "Not disclosed" };
    $("#practice-src").innerHTML = cite(P.cite);
    $("#practice-table").innerHTML = `
      <thead><tr><th scope="col"></th>${P.columns.map((c) => `<th scope="col">${esc(c)}</th>`).join("")}</tr></thead>
      <tbody>${P.rows.map((r) => `<tr><th scope="row">${esc(r.practice)}${r.plain ? `<small>${levels(r)}</small>` : ""}</th>${r.cells.map((s, i) =>
        `<td><span class="cell s-${s}" title="${esc(P.columns[i])}: ${STATUS_LABEL[s]}" aria-label="${STATUS_LABEL[s]}"></span></td>`).join("")}</tr>`).join("")}
      </tbody>
      ${P.grades ? `<tfoot class="lv-expert"><tr><th scope="row">FLI overall grade</th>${P.columns.map((c) => `<td class="grade">${esc(P.grades[c] || "—")}</td>`).join("")}</tr></tfoot>` : ""}`;
  }
  if (has("#incident-chart")) {
    const vals = D.safety.incidents, labels = D.safety.incidentLabels;
    const max = Math.max(...vals);
    $("#incident-chart").innerHTML = `<div class="hbars">${vals.map((v, i) => `
      <div class="hbar-row"><span class="hbar-label">${esc(labels[i])}</span><span class="hbar-track"><span class="hbar${i === vals.length - 1 ? " last" : ""}" style="width:${(v / max) * 100}%"></span></span><span class="hbar-val">${v}</span></div>`).join("")}</div>`;
    $("#incident-src").innerHTML = cite(D.safety.incidentsCite);
  }
  if (has("#policy-list")) {
    $("#policy-list").innerHTML = D.safety.policy.map((p) => `
      <li>
        <span class="policy-date">${fmtDate(p.date + "-01", { month: "short", year: "numeric" })}</span>
        <div>
          <p class="policy-title">${esc(p.title)}${cite(p.cite)}</p>
          <p class="policy-desc">${levels(p)}</p>
          <p class="policy-meta">${esc(p.where)} · <span class="status ${p.status.replace(/\s/g, "-")}">${esc(p.status)}</span></p>
        </div>
      </li>`).join("");
  }

  /* ---------- Research ---------- */
  function paperItem(p, meta) {
    const links = [
      p.arxiv && `<a href="https://arxiv.org/abs/${esc(p.arxiv)}" target="_blank" rel="noopener">arXiv:${esc(p.arxiv)}</a>`,
      p.code && `<a href="${esc(p.code)}">code</a>`,
    ].filter(Boolean).join(" · ");
    return `<article class="paper">
      <p class="paper-meta">${meta}</p>
      <h3><a href="${esc(p.url)}" target="_blank" rel="noopener">${esc(p.title)}</a></h3>
      ${p.authors ? `<p class="paper-authors lv-expert">${esc(p.authors)}${links ? ` · ${links}` : ""}</p>` : ""}
      <p class="paper-sum">${levels(p)}</p>
    </article>`;
  }
  if (has("#paper-list")) {
    let venue = "All";
    const render = () => {
      const list = D.papers.filter((p) => venue === "All" || p.venue === venue);
      $("#paper-list").innerHTML = list.map((p) => paperItem(p, `<span class="venue">${esc(p.venue)} ${esc(p.year)}</span> · ${esc(p.tag)} · ${esc(domainName[p.domain] || "")}`)).join("");
    };
    chipRow($("#venue-chips"), ["All", ...new Set(D.papers.map((p) => p.venue))], venue, (v) => { venue = v; render(); });
    render();
  }
  if (has("#conf-list")) {
    const dateRange = (a, b) => {
      if (!isDate(a)) return "Dates TBA";
      const start = fmtDate(a, { month: "short", day: "numeric" });
      const end = a.slice(0, 7) === b.slice(0, 7) ? String(+b.slice(8)) : fmtDate(b, { month: "short", day: "numeric" });
      return `${start}–${end}, ${b.slice(0, 4)}`;
    };
    const confs = [...D.conferences].sort((a, b) => (isDate(a.start) ? a.start : "9999").localeCompare(isDate(b.start) ? b.start : "9999"));
    const status = (c) => {
      const ev = isDate(c.start) ? daysUntil(c.start) : null, end = isDate(c.end) ? daysUntil(c.end) : null;
      if (ev !== null && ev <= 0 && end !== null && end >= 0) return `<span class="countdown soon">Happening now</span>`;
      if (isDate(c.deadline) && daysUntil(c.deadline) >= 0) {
        const dl = daysUntil(c.deadline);
        return `<span class="countdown ${dl <= 30 ? "soon" : ""}">Paper deadline in ${dl} day${dl === 1 ? "" : "s"}</span>`;
      }
      return `<span class="countdown past">${c.deadline === "TBA" ? "Deadline TBA" : "Deadline passed"}</span>`;
    };
    let area = "All";
    const render = () => {
      $("#conf-list").innerHTML = confs.filter((c) => area === "All" || c.area === area).map((c) => `<li>
        <a class="conf-short" href="${esc(c.url)}" target="_blank" rel="noopener">${esc(c.short)}</a>
        <span class="conf-dates">${dateRange(c.start, c.end)}</span>
        <span class="conf-where">${esc(c.location)}</span>
        ${status(c)}
      </li>`).join("");
    };
    chipRow($("#area-chips"), ["All", ...new Set(confs.map((c) => c.area))], area, (v) => { area = v; render(); });
    render();
  }
  if (has("#academia-list")) {
    let lab = "All";
    const render = () => {
      const list = D.academia.filter((a) => lab === "All" || a.lab === lab);
      $("#academia-list").innerHTML = list.map((a) => paperItem(a, `<span class="venue">${esc(a.lab)}</span> · ${esc(a.kind)} · ${fmtDate(a.date)}`)).join("");
    };
    chipRow($("#lab-chips"), ["All", ...new Set(D.academia.map((a) => a.lab))], lab, (v) => { lab = v; render(); });
    render();
    if (has("#lab-dir")) $("#lab-dir").innerHTML = D.labs.map((l) => `<li><a href="${esc(l.url)}" target="_blank" rel="noopener">${esc(l.short)}</a> <span class="muted">${esc(l.name)}</span></li>`).join("");
  }

  /* ---------- Timeline ---------- */
  if (has("#log-chart")) {
    const TYPES = D.eventTypes;
    const typeName = Object.fromEntries(TYPES.map((t) => [t.id, t.name]));
    const swatch = (t) => `<i class="sw" style="background:var(--ev-${t})"></i>`;
    let logDomain = "all", logType = "all", org = "date", majorOnly = false, pick = null, showAll = false;

    const months = [];
    {
      let [y, m] = D.changelog.map((e) => e.date).sort()[0].split("-").map(Number);
      const [ey, em] = D.meta.updated.split("-").map(Number);
      while (y < ey || (y === ey && m <= em)) { months.push(`${y}-${String(m).padStart(2, "0")}`); if (++m > 12) { m = 1; y++; } }
    }
    const partialMonth = months.at(-1) === D.meta.updated.slice(0, 7);
    const monthName = (k, opts = { month: "short" }) => fmtDate(k + "-01", opts);
    const monthTick = (k) => (k.endsWith("-01") || k === months[0] ? `${monthName(k)} ’${k.slice(2, 4)}` : monthName(k));
    const filtered = () => D.changelog.filter((e) =>
      (logDomain === "all" || e.domain === logDomain) && (logType === "all" || e.type === logType) && (!majorOnly || e.significance === 3));
    const tally = (events, keyFn, keys) => keys.map((key) => {
      const ev = events.filter((e) => keyFn(e) === key);
      return { key, total: ev.length, byType: TYPES.map((t) => ev.filter((e) => e.type === t.id).length) };
    });
    const niceStep = (v) => { const p = 10 ** Math.floor(Math.log10(v || 1)); return [1, 2, 5, 10].map((s) => s * p).find((s) => s >= v); };
    const topRounded = (x, y, w, h, r) => { r = Math.min(r, w / 2, h); return `M${x} ${y + h}V${y + r}Q${x} ${y} ${x + r} ${y}H${x + w - r}Q${x + w} ${y} ${x + w} ${y + r}V${y + h}Z`; };

    const tip = $("#chart-tip");
    const bindHover = (container, titleOf, rows) => container.querySelectorAll("[data-key]").forEach((el) => {
      const row = rows.find((r) => r.key === el.dataset.key);
      el.addEventListener("mousemove", (e) => {
        tip.innerHTML = `<p class="tip-title">${esc(titleOf(row.key))}</p><p class="tip-total">${row.total} event${row.total === 1 ? "" : "s"}</p><ul>${TYPES.map((t, i) => row.byType[i] ? `<li>${swatch(t.id)}${esc(t.name)}<b>${row.byType[i]}</b></li>` : "").join("")}</ul><p class="tip-hint">Click to ${pick && pick.key === row.key ? "clear" : "filter the list"}</p>`;
        placeTip(tip, e);
      });
      el.addEventListener("mouseleave", () => { tip.hidden = true; });
      el.addEventListener("click", () => { pick = pick && pick.key === row.key ? null : { kind: org, key: row.key }; tip.hidden = true; showAll = false; render(); });
    });

    const dateChart = (el, events) => {
      const rows = tally(events, (e) => e.date.slice(0, 7), months);
      const W = el.clientWidth || 800, H = 250, pl = 30, pr = 4, pt = 18, pb = 26;
      const max = Math.max(1, ...rows.map((r) => r.total));
      const step = niceStep(max / 4), top = Math.ceil(max / step) * step;
      const y = (v) => pt + (H - pt - pb) * (1 - v / top);
      const band = (W - pl - pr) / months.length, bw = Math.min(band * 0.64, 40);
      const every = band < 34 ? 2 : 1;
      const peak = rows.reduce((a, r) => (r.total > a.total ? r : a), rows[0]);
      let svg = "";
      for (let v = 0; v <= top; v += step) svg += `<line class="grid-line" x1="${pl}" x2="${W - pr}" y1="${y(v)}" y2="${y(v)}"/><text class="tick" x="${pl - 6}" y="${y(v) + 4}" text-anchor="end">${v}</text>`;
      rows.forEach((r, i) => {
        const x = pl + band * i + (band - bw) / 2;
        const dim = pick && pick.kind === "date" && pick.key !== r.key ? " dim" : "";
        let base = y(0);
        const segs = r.byType.map((n, ti) => ({ n, t: TYPES[ti].id })).filter((s) => s.n);
        segs.forEach((s, si) => {
          const h = y(0) - y(s.n), gap = si ? 2 : 0;
          svg += si === segs.length - 1 ? `<path class="seg-${s.t}${dim}" d="${topRounded(x, base - h + gap, bw, h - gap, 3)}"/>`
                                         : `<rect class="seg-${s.t}${dim}" x="${x}" y="${base - h + gap}" width="${bw}" height="${Math.max(0, h - gap)}"/>`;
          base -= h;
        });
        if (r.total && (r === peak || i === rows.length - 1)) svg += `<text class="val" x="${x + bw / 2}" y="${y(r.total) - 6}" text-anchor="middle">${r.total}</text>`;
        if (i % every === 0 || i === rows.length - 1) svg += `<text class="tick" x="${x + bw / 2}" y="${H - 8}" text-anchor="middle">${monthTick(r.key)}${partialMonth && i === rows.length - 1 ? "*" : ""}</text>`;
        svg += `<rect class="hit" data-key="${r.key}" x="${pl + band * i}" y="${pt}" width="${band}" height="${H - pt - pb}"/>`;
      });
      el.innerHTML = `<svg width="${W}" height="${H}" role="img" aria-label="Events per month, stacked by type. The list below has every event.">${svg}</svg>`;
      bindHover(el, (k) => monthName(k, { month: "long", year: "numeric" }) + (partialMonth && k === months.at(-1) ? " (to date)" : ""), rows);
    };
    const volumeChart = (el, events) => {
      const rows = tally(events, (e) => e.domain, D.domains.map((d) => d.id)).filter((r) => r.total).sort((a, b) => b.total - a.total);
      const max = Math.max(1, ...rows.map((r) => r.total));
      el.innerHTML = rows.length ? `<div class="vbars">${rows.map((r) => `
        <div class="vrow${pick && pick.kind === "volume" && pick.key !== r.key ? " dim" : ""}" data-key="${r.key}" role="button" tabindex="0">
          <span class="vlabel">${esc(domainName[r.key])}</span>
          <span class="vtrack"><span class="vbar" style="width:${(r.total / max) * 100}%">${r.byType.map((n, i) => n ? `<i class="seg-${TYPES[i].id}" style="flex:${n}"></i>` : "").join("")}</span></span>
          <span class="vval">${r.total}</span>
        </div>`).join("")}</div>` : `<p class="empty">No events match these filters.</p>`;
      bindHover(el, (k) => domainName[k], rows);
    };

    const render = () => {
      const events = filtered(), el = $("#log-chart");
      $("#log-chart-meta").textContent = `${events.length} events, ${monthName(months[0], { month: "short", year: "numeric" })} to ${monthName(months.at(-1), { month: "short", year: "numeric" })}`;
      (org === "date" ? dateChart : volumeChart)(el, events);
      el.insertAdjacentHTML("beforeend", `<p class="chart-legend">${TYPES.map((t) => `<span>${swatch(t.id)}${esc(t.name)}</span>`).join("")}${org === "date" && partialMonth ? `<span class="muted">* month to date</span>` : ""}</p>`);

      // The list doubles as the chart's table view.
      const inPick = (e) => !pick || (pick.kind === "date" ? e.date.startsWith(pick.key) : e.domain === pick.key);
      const list = events.filter(inPick);
      const byDate = (a, b) => b.date.localeCompare(a.date);
      const groups = org === "date"
        ? [...new Set(list.map((e) => e.date.slice(0, 7)))].sort().reverse().map((k) => ({ title: monthName(k, { month: "long", year: "numeric" }), items: list.filter((e) => e.date.startsWith(k)).sort(byDate) }))
        : tally(list, (e) => e.domain, D.domains.map((d) => d.id)).filter((r) => r.total).sort((a, b) => b.total - a.total).map((r) => ({ title: domainName[r.key], items: list.filter((e) => e.domain === r.key).sort(byDate) }));
      let budget = showAll ? Infinity : 25;
      $("#log-list").innerHTML = groups.map((g) => {
        const items = g.items.slice(0, Math.max(0, budget)); budget -= items.length;
        return items.length ? `<li class="log-group"><h3>${esc(g.title)} <span>${g.items.length}</span></h3><ol>${items.map((e) => `
          <li class="log-item${e.significance === 3 ? " major" : ""}">
            <span class="log-date">${fmtDate(e.date, { month: "short", day: "numeric" })}</span>
            <span class="log-body"><span>${esc(e.text)}${cite(e.cite)}</span>
              <span class="log-tags"><span class="type-tag">${swatch(e.type)}${esc(typeName[e.type])}</span>${org === "date" ? ` · ${esc(domainName[e.domain] || e.domain)}` : ""}${e.significance === 3 ? ` · <b>Major</b>` : ""}</span>
            </span>
          </li>`).join("")}</ol></li>` : "";
      }).join("") + (list.length > 25 && !showAll ? `<li class="log-more"><button type="button" class="btn" id="log-more">Show all ${list.length} events</button></li>` : "");
      const more = $("#log-more"); if (more) more.onclick = () => { showAll = true; render(); };
      const active = $("#log-active");
      active.hidden = !pick;
      if (pick) {
        active.innerHTML = `Showing ${esc(pick.kind === "date" ? monthName(pick.key, { month: "long", year: "numeric" }) : domainName[pick.key])}: ${list.length} event${list.length === 1 ? "" : "s"} <button type="button" class="text-btn" id="pick-clear">Clear</button>`;
        $("#pick-clear").onclick = () => { pick = null; render(); };
      }
    };
    document.querySelectorAll("[data-org]").forEach((b) => b.addEventListener("click", () => {
      org = b.dataset.org; pick = null; showAll = false;
      document.querySelectorAll("[data-org]").forEach((x) => x.setAttribute("aria-pressed", x === b));
      render();
    }));
    $("#major-only").addEventListener("change", (e) => { majorOnly = e.target.checked; pick = null; render(); });
    chipRow($("#type-chips"), ["all", ...TYPES.map((t) => t.id)], logType, (v) => { logType = v; pick = null; render(); }, (o) => (o === "all" ? "All types" : typeName[o]));
    $("#type-chips").querySelectorAll(".chip").forEach((b) => { if (b.dataset.v !== "all") b.insertAdjacentHTML("afterbegin", swatch(b.dataset.v)); });
    chipRow($("#log-chips"), ["all", ...D.domains.map((d) => d.id)], logDomain, (v) => { logDomain = v; pick = null; render(); }, (o) => (o === "all" ? "All fields" : domainName[o] || o));
    render();
    onResize($("#log-chart").parentElement, () => org === "date" && render());
  }

  /* ---------- Trends page (data from scripts/pull.py → data/series.js) ---------- */
  const S = window.TTF_SERIES;
  const fmtSci = (v) => { const e = Math.floor(Math.log10(v)), m = v / 10 ** e; return `${m >= 9.95 ? "10" : m.toFixed(m < 10 ? 1 : 0).replace(/\.0$/, "")}×10${supExp(e)}`; };
  const short = (v, d) => v.toFixed(d).replace(/\.0$/, "");
  const fmtUsd = (v) => (v >= 1e9 ? `$${short(v / 1e9, v >= 1e10 ? 0 : 1)}B` : v >= 1e6 ? `$${short(v / 1e6, v >= 1e7 ? 0 : 1)}M` : v >= 1e3 ? `$${Math.round(v / 1e3)}K` : `$${Math.round(v)}`);
  const fmtMins = (m) => (m < 1 ? `${Math.round(m * 60)} sec` : m < 60 ? `${+m.toPrecision(2)} min` : m < 60 * 24 ? `${+(m / 60).toPrecision(2)} hrs` : `${+(m / 60).toFixed(0)} hrs`);
  // Least-squares growth per year of log10(y) vs time, for points from `fromYear`.
  const fitGrowth = (pts, fromYear) => {
    const q = pts.filter((p) => new Date(p.x).getFullYear() >= fromYear);
    if (q.length < 3) return null;
    const xs = q.map((p) => p.x / YEARMS), ys = q.map((p) => Math.log10(p.y));
    const mx = xs.reduce((a, b) => a + b) / xs.length, my = ys.reduce((a, b) => a + b) / ys.length;
    const slope = xs.reduce((a, x, i) => a + (x - mx) * (ys[i] - my), 0) / xs.reduce((a, x) => a + (x - mx) ** 2, 0);
    const x0 = Math.min(...q.map((p) => p.x)), x1 = Math.max(...q.map((p) => p.x));
    const at = (t) => 10 ** (my + slope * (t / YEARMS - mx));
    return { perYear: 10 ** slope, line: [{ x: x0, y: at(x0) }, { x: x1, y: at(x1) }], n: q.length };
  };
  const records = (pts) => { let best = 0; return pts.filter((p) => (p.y > best ? (best = p.y, true) : false)); };

  if (has("#compute-fig") && S) {
    const all = S.compute.map((c) => ({ x: ms(c.d), y: c.flop, cls: c.frontier ? "pt-frontier" : "pt-other", r: c.frontier ? 4 : 3, c }));
    const frontier = all.filter((p) => p.c.frontier);
    const rec = records(frontier);
    rec.forEach((p) => { p.label = p.c.m; });
    const fit = fitGrowth(frontier, 2020);
    let showAll = true;
    const chart = zoomChart($("#compute-fig"), {
      id: "compute", points: all, yLog: true, height: 360, padLeft: 64, maxLabels: 6,
      xStart: Math.min(...all.map((p) => p.x)) - YEARMS, xEnd: ms(D.meta.updated) + 60 * DAYMS, initialYears: 16.9,
      presets: [["All", 0], ["Since 2010", 16.9], ["5 yrs", 5], ["2 yrs", 2]],
      lines: [fit && { pts: fit.line, cls: "fit-line" }, { pts: rec.map((p) => ({ x: p.x, y: p.y })), cls: "record-line" }].filter(Boolean),
      yTicks: (lo, hi) => pow10Ticks(lo, hi, (v, e) => `10${supExp(e)}`),
      aria: "Training compute of notable AI models over time, log scale",
      tip: (p) => `<p class="tip-title">${esc(p.c.m)}</p><p class="tip-total">${esc(p.c.org)} · ${fmtDate(p.c.d)}</p><p class="tip-hint">${fmtSci(p.c.flop)} FLOP${p.c.usd ? ` · ~${fmtUsd(p.c.usd)} to train` : ""}${p.c.conf ? ` · ${esc(p.c.conf.toLowerCase())}` : ""}${p.c.frontier ? " · frontier" : ""}</p>`,
      legend: `<span><i class="sw sw-frontier"></i>Frontier model</span><span><i class="sw sw-other"></i>Other notable model</span><span><i class="sw sw-record"></i>Record</span>${fit ? `<span><i class="sw sw-fit"></i>Trend since 2020</span>` : ""}`,
    });
    $("#compute-meta").textContent = `${S.compute.length} models · ${fit ? `frontier trend since 2020: ~${fit.perYear.toFixed(1)}× per year` : ""}`;
    $("#compute-all").addEventListener("change", (e) => { showAll = e.target.checked; chart.update(showAll ? all : frontier); });
    $("#compute-src").innerHTML = cite([S.sources.compute]);
  }

  if (has("#cost-fig") && S) {
    const pts = S.compute.filter((c) => c.usd && c.frontier).map((c) => ({ x: ms(c.d), y: c.usd, cls: "pt-frontier", r: 4, c }));
    records(pts).forEach((p) => { p.label = p.c.m; });
    const fit = fitGrowth(pts, 2020);
    zoomChart($("#cost-fig"), {
      id: "cost", points: pts, yLog: true, height: 300, padLeft: 64, maxLabels: 6,
      xStart: ms("2015-01-01"), xEnd: ms(D.meta.updated) + 60 * DAYMS,
      presets: [["Since 2015", 0], ["5 yrs", 5], ["2 yrs", 2]],
      lines: fit ? [{ pts: fit.line, cls: "fit-line" }] : [],
      yTicks: (lo, hi) => pow10Ticks(lo, hi, (v) => fmtUsd(v)),
      aria: "Estimated cost to train frontier AI models, log scale, 2023 dollars",
      tip: (p) => `<p class="tip-title">${esc(p.c.m)}</p><p class="tip-total">${esc(p.c.org)} · ${fmtDate(p.c.d)}</p><p class="tip-hint">~${fmtUsd(p.c.usd)} (2023 USD) · ${fmtSci(p.c.flop)} FLOP</p>`,
      legend: `<span><i class="sw sw-frontier"></i>Frontier model</span>${fit ? `<span><i class="sw sw-fit"></i>Trend since 2020</span>` : ""}`,
    });
    $("#cost-meta").textContent = `${pts.length} frontier models with a cost estimate${fit ? ` · trend since 2020: ~${fit.perYear.toFixed(1)}× per year` : ""}`;
    $("#cost-src").innerHTML = cite([S.sources.compute]);
  }

  if (has("#horizon-fig") && S) {
    const pts = S.horizon.map((h) => ({ x: ms(h.d), y: h.p50, lo: h.lo, hi: h.hi, cls: h.sota ? "pt-frontier" : "pt-other", r: h.sota ? 5 : 3.5, label: h.sota ? h.m : "", h }));
    const sota = pts.filter((p) => p.h.sota);
    const MIN_TICKS = [[1 / 6, "10 sec"], [1, "1 min"], [10, "10 min"], [60, "1 hr"], [240, "4 hrs"], [960, "16 hrs"], [2400, "40 hrs"]];
    zoomChart($("#horizon-fig"), {
      id: "horizon", points: pts, yLog: true, whiskers: true, height: 340, padLeft: 64, maxLabels: 6,
      xStart: ms("2019-01-01"), xEnd: ms(D.meta.updated) + 60 * DAYMS,
      presets: [["All", 0], ["3 yrs", 3], ["18 mo", 1.5], ["1 yr", 1]],
      lines: [{ pts: sota.map((p) => ({ x: p.x, y: p.y })), cls: "record-line" }],
      yTicks: (lo, hi) => MIN_TICKS.filter(([v]) => v >= lo && v <= hi),
      aria: "Length of software tasks AI agents complete with 50% success, by model release date, log scale",
      tip: (p) => `<p class="tip-title">${esc(p.h.m)}</p><p class="tip-total">Released ${fmtDate(p.h.d)}</p><p class="tip-hint">50% horizon ${fmtMins(p.h.p50)} (95% CI ${fmtMins(p.h.lo)}–${fmtMins(p.h.hi)})${p.h.sota ? " · state of the art" : ""}</p>`,
      legend: `<span><i class="sw sw-frontier"></i>State of the art at release</span><span><i class="sw sw-other"></i>Other model</span><span class="lv-expert">Whiskers: 95% CI</span>`,
    });
    const m = S.horizonMeta || {};
    $("#horizon-meta").textContent = [m.doubling_days_2023_on && `Doubling every ${Math.round(m.doubling_days_2023_on)} days since 2023`, m.doubling_days_all && `${Math.round(m.doubling_days_all)} days over the full record`].filter(Boolean).join(" · ");
    $("#horizon-src").innerHTML = cite([S.sources.horizon]);
  }

  if (has("#release-fig")) releaseChart($("#release-fig"));

  if (has("#small-series")) {
    $("#small-series").innerHTML = D.smallSeries.map((s) => {
      const max = Math.max(...s.points.map((p) => p[1]));
      return `<figure class="mini">
        <figcaption><h3>${esc(s.title)}</h3><p class="muted">${esc(s.sub)}${cite(s.cite)}</p></figcaption>
        <div class="hbars">${s.points.map(([label, v], i) => `
          <div class="hbar-row"><span class="hbar-label">${esc(label)}</span><span class="hbar-track"><span class="hbar${i === s.points.length - 1 ? " last" : ""}" style="width:${(v / max) * 100}%"></span></span><span class="hbar-val">${esc(s.fmt === "k" ? `${Math.round(v / 1000)}K` : s.fmt === "m" ? `${Math.round(v / 1e6)}M` : String(v))}</span></div>`).join("")}</div>
      </figure>`;
    }).join("");
  }

  /* ---------- Glossary ---------- */
  if (has("#glossary")) $("#glossary").innerHTML = D.glossary.map((g) => `<div><dt>${esc(g.term)}</dt><dd>${levels(g)}</dd></div>`).join("");

  /* ---------- Sources page: every source used anywhere on the site ---------- */
  if (has("#all-sources")) {
    const seen = new Map();
    const walk = (o) => {
      if (Array.isArray(o)) return o.forEach(walk);
      if (!o || typeof o !== "object") return;
      for (const [k, v] of Object.entries(o)) {
        if ((k === "cite" || k === "incidentsCite") && Array.isArray(v)) v.forEach((c) => { const s = srcOf(c); if (s && s.url !== "#") seen.set(keyOf(c), s); });
        else walk(v);
      }
    };
    walk(D);
    const TIER_ORDER = ["T1", "T1/T2", "T2", "T3", "Interested"];
    const tiers = TIER_ORDER.map((tier) => [tier, [...seen.values()].filter((s) => s.tier === tier).sort((a, b) => a.publisher.localeCompare(b.publisher))]).filter(([, l]) => l.length);
    const TIER_NAME = { T1: "Primary data and peer-reviewed research", "T1/T2": "Official and intergovernmental", T2: "Independent research and evaluation", T3: "Journalism", Interested: "Interested parties (companies reporting on themselves)" };
    $("#all-sources").innerHTML = tiers.map(([tier, list]) => `<h3>${esc(TIER_NAME[tier] || tier)} <span class="muted">${list.length}</span></h3><ol class="ref-list">${list.map((r) => refItem(r)).join("")}</ol>`).join("");

    const accessed = new Date().toISOString().slice(0, 10), yr = D.meta.updated.slice(0, 4);
    const CITES = {
      apa: `Tracking the Frontier. (${yr}). Tracking the Frontier: A public dashboard of AI progress, deployment and safety. https://trackingthefrontier.com`,
      bibtex: `@misc{trackingthefrontier${yr},\n  title        = {Tracking the Frontier: A public dashboard of AI progress, deployment and safety},\n  author       = {{Tracking the Frontier}},\n  year         = {${yr}},\n  howpublished = {\\url{https://trackingthefrontier.com}},\n  note         = {Accessed ${accessed}}\n}`,
    };
    let fmt = "apa";
    const show = () => { $("#cite-text").textContent = CITES[fmt]; };
    document.querySelectorAll("[data-cite-fmt]").forEach((b) => b.addEventListener("click", () => {
      fmt = b.dataset.citeFmt; show();
      document.querySelectorAll("[data-cite-fmt]").forEach((x) => x.setAttribute("aria-pressed", x === b));
    }));
    $("#cite-copy").addEventListener("click", async (e) => {
      try { await navigator.clipboard.writeText(CITES[fmt]); e.target.textContent = "Copied"; } catch (err) { e.target.textContent = "Select the text above"; }
      setTimeout(() => { e.target.textContent = "Copy"; }, 1800);
    });
    show();
  }

  /* ---------- Footer: sources cited on this page, then site links ---------- */
  $("#shell-bottom").outerHTML = `
    ${refs.length ? `<section class="wrap page-sources" id="sources">
      <h2>Sources on this page</h2>
      <ol class="ref-list">${refs.map((r, i) => refItem(r, `ref-${i + 1}`)).join("")}</ol>
      <p class="muted">Tiers: T1 primary data, T2 independent research, T3 journalism, Interested = a company reporting on itself. <a href="${ROOT}sources.html">All sources and standards →</a></p>
    </section>` : ""}
    <footer class="site-footer">
      <div class="wrap footer-inner">
        <div>
          <p class="brand brand-sm">${mark}Tracking the Frontier</p>
          <p class="muted">An independent public record of AI as it leaves the screen. In conversation with <a href="https://pacingthefrontier.com">Pacing the Frontier</a>. Content under <a href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a>.</p>
        </div>
        <nav class="footer-links" aria-label="Site">
          ${NAV.map(([, label, href]) => `<a href="${ROOT}${href}">${label}</a>`).join("")}
          <a href="${ROOT}about.html">About</a>
          <a href="${ROOT}sources.html">Sources</a>
          <a href="${ROOT}privacy.html">Privacy</a>
          <a href="${ROOT}terms.html">Terms</a>
        </nav>
      </div>
    </footer>`;

  /* ---------- Reading level + theme ---------- */
  function setLevel(l) {
    root.dataset.level = l;
    store.set("ttf-level", l);
    document.querySelectorAll("[data-set-level]").forEach((b) => b.setAttribute("aria-pressed", b.dataset.setLevel === l));
  }
  document.querySelectorAll("[data-set-level]").forEach((b) => b.addEventListener("click", () => setLevel(b.dataset.setLevel)));
  setLevel(root.dataset.level || "plain");
  $("#theme-btn").addEventListener("click", () => {
    const dark = root.dataset.theme ? root.dataset.theme === "dark" : matchMedia("(prefers-color-scheme: dark)").matches;
    root.dataset.theme = dark ? "light" : "dark";
    store.set("ttf-theme", root.dataset.theme);
  });
})();
