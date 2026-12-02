/* Hero corpus strip, findings matrix, table links and BibTeX copy. */
(function () {
  "use strict";
  const PAPERS = window.SURVEY_PAPERS || [];
  const TX = window.SURVEY_TAXONOMY;
  if (!TX) return;
  const $ = (s, r = document) => r.querySelector(s);
  const esc = (s) => String(s == null ? "" : s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const corpus = PAPERS.filter((p) => p.corpus);
  const FAM_ORDER = ["classical", "rl", "demo", "lbm"];
  const FAM_COLOR = { classical: "#2696C2", rl: "#C2449B", demo: "#EB9A47", lbm: "#227C48" };

  function goExplorer() {
    document.getElementById("explorer").scrollIntoView({ behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
  }

  // ------------------------------------------------------------ hero strip
  const strip = $("#strip");
  const labels = $("#strip-labels");
  if (strip && labels) {
    for (const f of FAM_ORDER) {
      const works = corpus.filter((p) => p.family === f)
        .sort((a, b) => (a.subgroup || "").localeCompare(b.subgroup || "") || a.id - b.id);
      const g = document.createElement("div");
      g.className = "strip-group";
      g.style.flex = `${works.length} 1 0`;
      for (const p of works) {
        const m = document.createElement("span");
        m.className = "strip-mark";
        m.setAttribute("aria-hidden", "true");
        m.style.background = FAM_COLOR[f];
        m.title = `[${p.id}] ${p.method || p.title}`;
        const go = () => { goExplorer(); window.Explorer && window.Explorer.focusPaper(p.id); };
        m.addEventListener("click", go);
        g.appendChild(m);
      }
      strip.appendChild(g);
      const l = document.createElement("span");
      l.style.flex = `${works.length} 1 0`;
      l.innerHTML = `<b>${esc(TX.families[f].short)}</b> ${works.length}`;
      l.title = TX.families[f].label;
      labels.appendChild(l);
    }
  }

  if (strip) strip.setAttribute("aria-label", `The ${corpus.length} works in the corpus: ` +
    FAM_ORDER.map((f) => `${corpus.filter((p) => p.family === f).length} ${TX.families[f].label}`).join(", "));

  // ------------------------------------------------------------ findings matrix
  const table = $("#matrix");
  if (table) {
    const rows = [
      { key: "classical", label: TX.families.classical.label, fam: "classical", m: (p) => p.family === "classical" },
      { key: "rl", label: TX.families.rl.label, fam: "rl", m: (p) => p.family === "rl" },
      { key: "demo-il", label: "Demo-based (a) imitation-learned", fam: "demo", m: (p) => p.family === "demo" && p.subgroup === "il" },
      { key: "demo-ref", label: "Demo-based (b) motion references", fam: "demo", m: (p) => p.family === "demo" && p.subgroup === "ref" },
      { key: "lbm", label: TX.families.lbm.label, fam: "lbm", m: (p) => p.family === "lbm" },
    ];
    const spaceCols = ["cart", "joint", "pose", "base", "fic", "prim", "latent"].map((k) => ({
      key: k, label: { cart: "Cart.", joint: "Joint", pose: "Pose", base: "Base", fic: "F/I/C", prim: "Prim.", latent: "Latent" }[k],
      full: TX.spaces[k].label, m: (p) => p.space === k }));
    const trainCols = ["sim", "sim2real", "simreal", "real"].map((k) => ({
      key: k, label: TX.training[k].label, full: `Trained: ${TX.training[k].label}`, m: (p) => p.training === k }));

    // sequential ramp, one hue light -> dark
    const RAMP = [[1, "#E8EFF8"], [3, "#CADCF0"], [6, "#9EBEE3"], [11, "#5F90CC"], [21, "#2F5F9E"]];
    const shade = (n) => { let c = null; for (const [t, col] of RAMP) if (n >= t) c = col; return c; };

    const cell = (ps, label) => {
      const n = ps.length;
      if (!n) return `<td><button type="button" class="cell zero" tabindex="-1" aria-label="${esc(label)}: none" disabled>–</button></td>`;
      const bg = shade(n);
      const dark = n >= 11 ? " dark" : "";
      return `<td><button type="button" class="cell${dark}" style="background:${bg}" data-label="${esc(label)}" data-ids="${ps.map((p) => p.id).join(",")}" aria-label="${esc(label)}: ${n} works">${n}</button></td>`;
    };

    let html = `<thead><tr class="grp"><th></th><th colspan="${spaceCols.length}" scope="colgroup">Correction space</th><th class="gap"></th><th colspan="${trainCols.length}" scope="colgroup">Where the residual is trained</th><th class="gap"></th><th></th></tr>`;
    html += `<tr><th scope="col"><span class="sr-only">Base-policy family</span></th>` +
      spaceCols.map((c) => `<th scope="col" title="${esc(c.full)}">${esc(c.label)}</th>`).join("") + `<th class="gap"></th>` +
      trainCols.map((c) => `<th scope="col">${esc(c.label)}</th>`).join("") + `<th class="gap"></th><th scope="col">Total</th></tr></thead><tbody>`;
    for (const r of rows) {
      const rp = corpus.filter(r.m);
      html += `<tr><th scope="row" class="fam-${r.fam}"><span class="sw"></span>${esc(r.label)}</th>` +
        spaceCols.map((c) => cell(rp.filter(c.m), `${r.label} × ${c.full}`)).join("") + `<td class="gap"></td>` +
        trainCols.map((c) => cell(rp.filter(c.m), `${r.label} × ${c.full}`)).join("") + `<td class="gap"></td>` +
        cell(rp, r.label) + `</tr>`;
    }
    html += `<tr class="total"><th scope="row">All families</th>` +
      spaceCols.map((c) => cell(corpus.filter(c.m), c.full)).join("") + `<td class="gap"></td>` +
      trainCols.map((c) => cell(corpus.filter(c.m), c.full)).join("") + `<td class="gap"></td>` +
      cell(corpus, "All corpus works") + `</tr></tbody>`;
    table.insertAdjacentHTML("beforeend", html);

    table.addEventListener("click", (e) => {
      const b = e.target.closest(".cell[data-ids]");
      if (!b || !window.Explorer) return;
      const ids = new Set(b.dataset.ids.split(",").map(Number));
      window.Explorer.selectFilter({ label: b.dataset.label, match: (p) => ids.has(p.id) });
      goExplorer();
    });

    const ramp = $("#ramp");
    if (ramp) ramp.innerHTML = "Works" + RAMP.map(([t, c], i) => {
      const next = RAMP[i + 1];
      const range = next ? (next[0] - 1 === t ? `${t}` : `${t}–${next[0] - 1}`) : `${t}+`;
      return `<i style="background:${c}" title="${range}"></i>${range}`;
    }).join(" ");

    // caption computed from the data so it stays in sync with papers.js
    const cnt = (f) => corpus.filter(f).length;
    const action = cnt((p) => TX.spaces[p.space] && TX.spaces[p.space].inj === 1);
    const fic = cnt((p) => p.space === "fic");
    const ficClassical = cnt((p) => p.space === "fic" && p.family === "classical");
    const ficLbm = cnt((p) => p.space === "fic" && p.family === "lbm");
    const latent = cnt((p) => p.space === "latent");
    const real = cnt((p) => p.training === "real" || p.training === "simreal");
    const cap = $("#matrix-caption");
    if (cap) cap.textContent =
      `${action} of ${corpus.length} works correct the action itself. Only ${fic} act on force, impedance or controller signals, ` +
      `${ficClassical} of them on classical controllers${ficLbm === 0 ? " and none on an LBM" : ""}. ` +
      `Latent residuals remain rare (${latent}), and ${real} works update the residual with real-robot data.`;
  }

  // ------------------------------------------------------------ table VII references
  document.addEventListener("click", (e) => {
    const b = e.target.closest("button.ref[data-ref]");
    if (!b || !window.Explorer) return;
    goExplorer();
    window.Explorer.focusPaper(Number(b.dataset.ref));
  });

  // ------------------------------------------------------------ BibTeX
  const copy = $("#copy-bib");
  if (copy) copy.addEventListener("click", async () => {
    const text = $("#bibtex").innerText;
    try {
      await navigator.clipboard.writeText(text);
      copy.textContent = "Copied";
    } catch (e) {
      const r = document.createRange(); r.selectNodeContents($("#bibtex"));
      const s = getSelection(); s.removeAllRanges(); s.addRange(r);
      copy.textContent = "Press Ctrl+C";
    }
    setTimeout(() => { copy.textContent = "Copy BibTeX"; }, 1800);
  });
})();
