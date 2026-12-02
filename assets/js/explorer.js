/* Framework explorer: module filters, paper list and pipeline tracing. */
(function () {
  "use strict";
  const PAPERS = window.SURVEY_PAPERS || [];
  const TX = window.SURVEY_TAXONOMY;
  const fw = document.getElementById("fw");
  if (!fw || !TX) return;

  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
  const esc = (s) => String(s == null ? "" : s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const byId = new Map(PAPERS.map((p) => [p.id, p]));

  const list = $("#plist");
  const status = $("#ex-status");
  const q = $("#q");
  const tip = $("#tip");
  const wireSvg = $("#wires");
  const wireLabels = $("#wire-labels");

  const state = { mode: "corpus", filter: null, query: "", open: null, preview: null };

  // ------------------------------------------------------------ membership
  const members = {};
  for (const [id, n] of Object.entries(TX.nodes)) {
    members[id] = PAPERS.filter((p) => { try { return !!n.match(p); } catch (e) { return false; } });
  }
  const inMode = (p) => state.mode === "all" || p.corpus;
  const nodeEls = $$("[data-node]", fw).filter((el) => members[el.dataset.node]);

  // ------------------------------------------------------------ counts & classes
  function paintNodes() {
    // hovered paper wins over the clicked one; both trace the paper through the framework
    const tracedId = state.preview != null ? state.preview : state.open;
    const open = tracedId != null ? byId.get(tracedId) : null;
    for (const el of nodeEls) {
      const id = el.dataset.node;
      const all = members[id];
      const c = all.filter(inMode).length;
      const nc = el.querySelector(".nc");
      if (nc) nc.textContent = !all.length ? "–" : String(c || all.length);
      const disabled = all.length === 0;
      el.setAttribute("aria-disabled", disabled ? "true" : "false");
      el.classList.toggle("is-other", !disabled && c === 0);
      const active = state.filter && state.filter.node === id;
      el.classList.toggle("is-active", !!active);
      el.setAttribute("aria-pressed", active ? "true" : "false");
      const hit = open ? all.some((p) => p.id === open.id) : false;
      el.classList.toggle("is-hit", hit);
      el.classList.toggle("is-dim", !!open && !hit);
    }
    // whole groups (blocks) that contain the traced paper
    for (const b of $$(".blk", fw)) {
      const hasHit = !!open && !!b.querySelector(".node.is-hit");
      const neutral = b.classList.contains("blk-form") || b.classList.contains("blk-ix");
      b.classList.toggle("is-hit", hasHit);
      b.classList.toggle("is-dim", !!open && !hasHit && !neutral);
    }
    $("#n-corpus").textContent = PAPERS.filter((p) => p.corpus).length;
    $("#n-all").textContent = PAPERS.length;
    $$(".seg button").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.mode === state.mode)));
  }

  // ------------------------------------------------------------ list
  function matchesQuery(p) {
    if (!state.query) return true;
    const hay = `${p.id} ${p.title} ${p.authorsFull} ${p.method || ""} ${p.venue} ${p.year} ${p.base || ""}`.toLowerCase();
    return state.query.toLowerCase().split(/\s+/).filter(Boolean).every((t) => hay.includes(t));
  }

  function visiblePapers() {
    return PAPERS.filter((p) => inMode(p) && (!state.filter || state.filter.ids.has(p.id)) && matchesQuery(p));
  }

  function linkFor(p) {
    if (p.link) {
      const isArxiv = /arxiv\.org/.test(p.link);
      return { href: p.link, text: isArxiv ? "Open on arXiv" : "Open paper" };
    }
    return { href: "https://scholar.google.com/scholar?q=" + encodeURIComponent(p.title), text: "Find on Google Scholar" };
  }

  function sectionLabel(s) {
    const name = TX.sections[s];
    return name ? `§${s} ${name}` : `§${s}`;
  }

  function detailHTML(p) {
    const rows = [];
    if (p.corpus) {
      const fam = TX.families[p.family];
      let famHTML = `<button type="button" class="go fam-${p.family}" data-go="fam-${p.family}"><span class="sw"></span>${esc(fam.label)}</button>`;
      if (p.subgroup) famHTML += `<button type="button" class="go" data-go="sub-${p.subgroup}">${esc(TX.subgroups[p.subgroup].label)}</button>`;
      if (p.method) rows.push(["Method", esc(p.method)]);
      rows.push(["Base-policy family", famHTML]);
      rows.push(["Base policy", esc(p.base)]);
      const sp = TX.spaces[p.space];
      rows.push(["Correction space",
        `<button type="button" class="go" data-go="sp-${p.space}">${esc(sp.label)}</button><button type="button" class="go" data-go="inj-${sp.inj}">Injection point ${sp.inj}</button>` +
        (p.spaceDetail && p.spaceDetail.toLowerCase() !== sp.label.toLowerCase() ? `<span class="flag">As reported: ${esc(p.spaceDetail)}</span>` : "")]);
      const tr = TX.training[p.training];
      rows.push(["Training", `<button type="button" class="go" data-go="tr-${p.training}">${esc(tr.label)}</button>` +
        (p.trainingFlag ? `<span class="flag">${esc(TX.trainingFlags[p.trainingFlag])}</span>` : "")]);
      if (p.obs && p.obs.length) rows.push(["Observes", p.obs.map((o) => `<button type="button" class="go" data-go="obs-${o}">${esc((TX.observations[o] || { label: o }).label)}</button>`).join("")]);
    } else {
      rows.push(["Published in", esc(p.venueFull || p.venue)]);
    }
    rows.push(["Authors", esc(p.authorsFull)]);
    if (p.sections && p.sections.length) rows.push(["Discussed in", p.sections.map((s) => esc(sectionLabel(s))).join("<br>")]);
    const l = linkFor(p);
    return `<div class="pi-detail" id="pd-${p.id}"><dl>${rows.map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`).join("")}</dl>` +
      `<a class="pi-link" href="${esc(l.href)}" target="_blank" rel="noopener">${l.text}</a></div>`;
  }

  function itemHTML(p) {
    const open = state.open === p.id;
    const cls = ["pi", p.corpus ? `is-corpus fam-${p.family}` : "is-ref", open ? "is-open" : ""].join(" ");
    const meta = [p.authors, [p.venue, p.year].filter(Boolean).join(" ")].filter(Boolean).join(", ");
    return `<li class="${cls}" data-id="${p.id}"><button type="button" class="pi-row" aria-expanded="${open}" aria-controls="pd-${p.id}">` +
      `<span class="pi-n">[${p.id}]</span><span><span class="pi-title">${esc(p.title)}</span><span class="pi-meta">${esc(meta)}</span></span></button>` +
      (open ? detailHTML(p) : "") + `</li>`;
  }

  function renderList() {
    const items = visiblePapers();
    if (!items.length) {
      list.innerHTML = `<li class="empty">No works match${state.query ? ` “${esc(state.query)}”` : ""} here. Clear the filter or switch to all references.</li>`;
    } else {
      list.innerHTML = items.map(itemHTML).join("");
    }
    const total = PAPERS.filter(inMode).length;
    let html = "";
    if (state.filter) {
      html += `<span class="flt"><span>${esc(state.filter.label)}</span><button type="button" data-clear aria-label="Clear module filter">×</button></span>`;
      html += `<span>${items.length} of ${total}</span>`;
      if (state.filter.note) html += `<span class="note">${esc(state.filter.note)}</span>`;
    } else {
      html += `<span>${items.length} ${state.mode === "corpus" ? "works in the corpus" : "references"}</span>`;
    }
    if (state.open != null && byId.get(state.open)) {
      const p = byId.get(state.open);
      html += `<span class="note">Tracing [${p.id}]${p.method ? " " + esc(p.method) : ""}: highlighted modules contain this work.</span>`;
    }
    status.innerHTML = html;
  }

  function render() {
    paintNodes();
    renderList();
  }

  // ------------------------------------------------------------ actions
  function setMode(mode, rerender = true) {
    state.mode = mode;
    if (rerender) render();
  }

  function selectNode(id) {
    const n = TX.nodes[id];
    if (!n || !members[id].length) return;
    if (state.filter && state.filter.node === id) { clearFilter(); return; }
    const corpusCount = members[id].filter((p) => p.corpus).length;
    let note = "";
    if (state.mode === "corpus" && corpusCount === 0) {
      state.mode = "all";
      note = "These works sit outside the residual RL corpus, so all references are shown.";
    } else if (n.kind === "cited") {
      note = `Works cited in §${n.section} ${TX.sections[n.section] || ""}.`.replace(/\s+\.$/, ".");
    }
    state.filter = { node: id, label: n.label, ids: new Set(members[id].map((p) => p.id)), note };
    if (state.open != null && !state.filter.ids.has(state.open)) state.open = null;
    render();
    list.scrollTop = 0;
    if (window.matchMedia("(max-width: 1100px)").matches) $(".ex-list").scrollIntoView({ behavior: "smooth", block: "start" });
  }

  function selectFilter({ label, match, note }) {
    const ids = new Set(PAPERS.filter(match).map((p) => p.id));
    state.filter = { node: null, label, ids, note: note || "" };
    state.open = null;
    state.mode = PAPERS.some((p) => ids.has(p.id) && !p.corpus) && !PAPERS.some((p) => ids.has(p.id) && p.corpus) ? "all" : state.mode;
    render();
    list.scrollTop = 0;
  }

  function clearFilter() {
    state.filter = null;
    render();
  }

  function clearAll() {
    state.filter = null;
    state.open = null;
    render();
  }

  function scrollToOpen() {
    const el = list.querySelector(`.pi[data-id="${state.open}"]`);
    if (el) list.scrollTop = Math.max(0, el.offsetTop - list.offsetTop - 8);
  }

  function togglePaper(id) {
    state.open = state.open === id ? null : id;
    render();
    if (state.open != null) scrollToOpen();
  }

  function focusPaper(id) {
    const p = byId.get(id);
    if (!p) return;
    if (!p.corpus) state.mode = "all";
    if (state.filter && !state.filter.ids.has(id)) state.filter = null;
    state.query = "";
    q.value = "";
    state.open = id;
    render();
    scrollToOpen();
  }

  // ------------------------------------------------------------ events
  fw.addEventListener("click", (e) => {
    const el = e.target.closest("[data-node]");
    if (!el || el.getAttribute("aria-disabled") === "true") return;
    selectNode(el.dataset.node);
  });

  list.addEventListener("click", (e) => {
    const go = e.target.closest("[data-go]");
    if (go) { selectNodeKeepOpen(go.dataset.go); return; }
    const row = e.target.closest(".pi-row");
    if (row) togglePaper(Number(row.closest(".pi").dataset.id));
  });

  function selectNodeKeepOpen(id) {
    const keep = state.open;
    if (state.filter && state.filter.node === id) return;
    selectNode(id);
    if (keep != null && state.filter && state.filter.ids.has(keep)) { state.open = keep; render(); scrollToOpen(); }
  }

  // hover (or keyboard focus) on a work previews its trace without clicking
  function setPreview(id) {
    if (state.preview === id) return;
    state.preview = id;
    paintNodes();
  }
  if (window.matchMedia("(hover: hover)").matches) {
    list.addEventListener("pointerover", (e) => {
      const li = e.target.closest(".pi[data-id]");
      if (li) setPreview(Number(li.dataset.id));
    });
    list.addEventListener("pointerleave", () => setPreview(null));
  }
  list.addEventListener("focusin", (e) => {
    const li = e.target.closest(".pi[data-id]");
    if (li) setPreview(Number(li.dataset.id));
  });
  list.addEventListener("focusout", (e) => { if (!list.contains(e.relatedTarget)) setPreview(null); });

  status.addEventListener("click", (e) => { if (e.target.closest("[data-clear]")) clearFilter(); });

  $$(".seg button").forEach((b) => b.addEventListener("click", () => {
    if (state.filter && state.filter.note && b.dataset.mode === "corpus") state.filter.note = "";
    setMode(b.dataset.mode);
  }));

  let qTimer;
  q.addEventListener("input", () => {
    clearTimeout(qTimer);
    qTimer = setTimeout(() => { state.query = q.value.trim(); renderList(); }, 90);
  });

  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") {
      if (document.activeElement === q && q.value) { q.value = ""; state.query = ""; renderList(); return; }
      if (state.filter || state.open != null) clearAll();
      hideTip();
    }
  });

  // ------------------------------------------------------------ tooltip
  function showTip(el) {
    const id = el.dataset.node;
    const n = TX.nodes[id];
    if (!n) return;
    const all = members[id];
    const c = all.filter(inMode).length;
    let meta;
    if (!all.length) meta = "Not annotated yet: add tags to data/papers.js to activate this module.";
    else if (c === 0) meta = `${all.length} references outside the corpus`;
    else meta = `${c} ${state.mode === "corpus" ? "corpus works" : "references"}${n.kind === "cited" ? ` cited in §${n.section}` : ""}`;
    tip.innerHTML = `<b>${esc(n.label)}</b>${esc(n.desc || "")}<span class="tip-meta">${esc(meta)}</span>`;
    tip.hidden = false;
    const r = el.getBoundingClientRect();
    const tr = tip.getBoundingClientRect();
    let x = r.left + r.width / 2 - tr.width / 2;
    x = Math.max(8, Math.min(window.innerWidth - tr.width - 8, x));
    let y = r.top - tr.height - 8;
    if (y < 64) y = r.bottom + 8;
    tip.style.left = x + "px";
    tip.style.top = y + "px";
  }
  function hideTip() { tip.hidden = true; }
  if (window.matchMedia("(hover: hover)").matches) {
    fw.addEventListener("pointerover", (e) => { const el = e.target.closest("[data-node]"); if (el) showTip(el); });
    fw.addEventListener("pointerout", (e) => { const el = e.target.closest("[data-node]"); if (el && !el.contains(e.relatedTarget)) hideTip(); });
  }
  fw.addEventListener("focusin", (e) => { const el = e.target.closest("[data-node]"); if (el) showTip(el); });
  fw.addEventListener("focusout", hideTip);
  window.addEventListener("scroll", hideTip, { passive: true });

  // ------------------------------------------------------------ wires
  const NS = "http://www.w3.org/2000/svg";
  const COLORS = { ink: "#8A93A6", base: "#6A4FD6", res: "#D2373C" };

  function rect(el, origin) {
    const r = el.getBoundingClientRect();
    const l = r.left - origin.left, t = r.top - origin.top;
    return { l, t, r: l + r.width, b: t + r.height, cx: l + r.width / 2, cy: t + r.height / 2, w: r.width, h: r.height };
  }

  function drawWires() {
    wireSvg.innerHTML = "";
    wireLabels.innerHTML = "";
    const form = $("#blk-form"), space = $("#blk-space");
    if (!form || !space) return;
    const origin = fw.getBoundingClientRect();
    const F = rect(form, origin), S = rect(space, origin);
    if (S.l < F.r) return; // stacked (narrow) layout: no wires

    const defs = document.createElementNS(NS, "defs");
    for (const [k, c] of Object.entries(COLORS)) {
      const m = document.createElementNS(NS, "marker");
      m.setAttribute("id", "ah-" + k);
      m.setAttribute("viewBox", "0 0 10 10");
      m.setAttribute("refX", "8.5"); m.setAttribute("refY", "5");
      m.setAttribute("markerWidth", "7"); m.setAttribute("markerHeight", "7");
      m.setAttribute("orient", "auto-start-reverse");
      const p = document.createElementNS(NS, "path");
      p.setAttribute("d", "M0,0 L10,5 L0,10 z");
      p.setAttribute("fill", c);
      m.appendChild(p);
      defs.appendChild(m);
    }
    wireSvg.appendChild(defs);

    const path = (d, color, opts = {}) => {
      const p = document.createElementNS(NS, "path");
      p.setAttribute("d", d);
      p.setAttribute("fill", "none");
      p.setAttribute("stroke", COLORS[color]);
      p.setAttribute("stroke-width", opts.w || 1.6);
      p.setAttribute("stroke-linejoin", "round");
      if (opts.dash) p.setAttribute("stroke-dasharray", opts.dash);
      if (opts.arrow !== false) p.setAttribute("marker-end", `url(#ah-${color})`);
      wireSvg.appendChild(p);
    };
    const label = (x, y, html, cls) => {
      const s = document.createElement("span");
      s.className = "wl " + (cls || "");
      s.style.left = x + "px";
      s.style.top = y + "px";
      s.innerHTML = html;
      wireLabels.appendChild(s);
    };
    const A = (sup) => `<i>a</i><span class="ss"><sup>${sup || "&nbsp;"}</sup><sub>t</sub></span>`;

    const fam = rect($("#blk-fam"), origin);
    const obs = rect($("#blk-obs"), origin);
    const base = rect($("#box-base"), origin);
    const res = rect($("#box-res"), origin);
    const combC = rect($("#n-comb svg"), origin);
    const combB = rect($("#n-comb"), origin);
    const comb = { cx: combC.cx, cy: combC.cy, r: combC.r, t: combB.t, b: combB.b };
    const z = rect($("#n-z"), origin);
    const gen = rect($("#n-gen"), origin);
    const ctrl = rect($("#n-ctrl"), origin);
    const app = rect($("#blk-app"), origin);
    const ev = rect($("#blk-eval"), origin);
    const learn = rect($("#blk-learn"), origin);

    // base-policy families feed the frozen base (dashed violet)
    const yFam = Math.min(Math.max(base.cy, fam.t + 24), fam.b - 24);
    const xm1 = (fam.r + F.l) / 2;
    path(`M${fam.r},${yFam} H${xm1} V${base.cy} H${base.l - 2}`, "base", { dash: "5 4" });

    // observation into the formulation
    const yObs = Math.min(Math.max(obs.cy, F.t + 20), F.b - 20);
    path(`M${obs.r},${yObs} H${F.l - 2}`, "ink");
    label((obs.r + F.l) / 2, yObs - 13, `<i>o</i><sub>t</sub>`, "ink");

    // base action and residual action into the combination
    path(`M${base.r},${base.cy} H${comb.cx} V${comb.t - 2}`, "base");
    label((base.r + comb.cx) / 2, base.cy, A("b"), "base inside");
    path(`M${res.r},${res.cy} H${comb.cx} V${comb.b + 2}`, "res");
    label((res.r + comb.cx) / 2, res.cy, A("r"), "res inside");

    // residual reaches into the base: latent (4) and generator (3)
    path(`M${z.cx},${res.t} V${z.b + 2}`, "res");
    path(`M${gen.cx},${res.t} V${gen.b + 2}`, "res");

    // executed action out to the correction spaces
    path(`M${comb.r},${comb.cy} H${S.l - 2}`, "ink");
    label((comb.r + S.l) / 2 + 4, comb.cy - 13, A(""), "ink");

    // spaces to the low-level controller, then to applications and evaluation
    path(`M${S.r},${ctrl.cy} H${ctrl.l - 2}`, "ink");
    const xm2 = (ctrl.r + app.l) / 2;
    path(`M${ctrl.r},${ctrl.cy} H${xm2} V${app.cy} H${app.l - 2}`, "ink");
    path(`M${ctrl.r},${ctrl.cy} H${xm2} V${ev.cy} H${ev.l - 2}`, "ink");

    // reward from the learning block up to the residual (dashed red)
    const xr = Math.min(Math.max(res.cx, learn.l + 30), learn.r - 30);
    path(`M${xr},${learn.t} V${res.b + 2}`, "res", { dash: "5 4" });
    label(xr + 34, (learn.t + res.b) / 2, `reward <i>r</i><sub>t</sub>`, "res");
  }

  let raf;
  const schedule = () => { cancelAnimationFrame(raf); raf = requestAnimationFrame(drawWires); };
  if ("ResizeObserver" in window) new ResizeObserver(schedule).observe(fw);
  window.addEventListener("resize", schedule);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(schedule);

  // ------------------------------------------------------------ init
  render();
  schedule();

  window.Explorer = { selectNode, selectFilter, focusPaper, clearAll, members };
})();
