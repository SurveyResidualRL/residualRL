# Learning What's Left — project page

Static project page for *Learning What's Left: A Survey of Residual Reinforcement Learning for Robotic Manipulation*, with an interactive framework explorer that classifies every work in the survey.

No build step, no dependencies: plain HTML, CSS and JavaScript. It also works when you open `index.html` directly from disk.

## Publish on GitHub Pages

1. Create a repository (for example `residual-rl-survey`) and upload the contents of this folder to the root of the `main` branch.
2. In the repository go to **Settings → Pages**, choose **Deploy from a branch**, branch `main`, folder `/ (root)`, and save.
3. After a minute the page is live at `https://<user>.github.io/<repo>/`.

The empty `.nojekyll` file tells GitHub Pages to serve the files as they are.

## Before publishing

Search `index.html` for `EDIT` and `TODO`:

- authors, author links and affiliations (hero)
- arXiv and GitHub links (navigation, hero button, footer)
- the abstract (the current text is a draft written from the introduction)
- the BibTeX entry
- `assets/img/fig1-growth.png`: Fig. 1 extracted from the PDF at its embedded resolution; replace it with a higher-resolution export if you have one

## Files

```
index.html               page structure and static text
assets/css/style.css     all styles (colour tokens at the top)
assets/js/explorer.js    framework explorer: module filters, list, tracing, connectors
assets/js/main.js        hero strip, findings matrix, Table VII links, BibTeX copy
data/papers.js           one entry per bibliography item (176), 107 flagged as corpus
data/taxonomy.js         module labels, descriptions and the rule that fills each module
assets/img/              favicon, Fig. 1, and Fig. 2 as the static fallback
```

## Editing the data

Every module count, the findings matrix and the hero strip are computed from `data/papers.js`, so editing an entry updates the whole page.

A corpus entry looks like this:

```js
{
  "id": 14,                       // reference number in the paper
  "title": "ForceRFT: Refining VLA Actions Through Force-Guided Residual Reinforcement Learning",
  "authors": "Wang et al.",       // shown in the list
  "authorsFull": "Y. Wang, C. Zhang, ...",
  "venue": "arXiv", "year": 2026,
  "link": "https://arxiv.org/abs/2609.22840",   // null → Google Scholar search
  "corpus": true,
  "method": "ForceRFT",
  "family": "lbm",                // classical | rl | demo | lbm
  "subgroup": null,               // il | ref (demo-based only)
  "base": "VLA (SmolVLA)",
  "space": "pose",                // cart | joint | pose | base | fic | prim | latent
  "spaceDetail": "Pose (pos. + ori., bounded)",
  "training": "real",             // sim | sim2real | simreal | real
  "trainingFlag": null,           // distilled (¶) | replayed (‡) | null
  "sections": ["IV-A", "VI-A"],   // where the survey cites it
  "obs": []                       // vision | force | proprio | language
}
```

- **Adding a paper:** append an entry with a new `id` and `"corpus": true`. Non-corpus references only need `id`, `title`, `authors`, `authorsFull`, `venue`, `year`, `link`, `"corpus": false` and `sections`.
- **Observation modules:** they are greyed out until you tag papers. Add values to `obs` (for example `"obs": ["vision", "force"]`) and the four observation modules activate automatically.
- **Section modules** (learning, applications, benchmarks, alternatives) list the works whose `sections` contain that section id. They were extracted from the citations in the text of each subsection.
- **Labels and descriptions** for every module and tooltip live in `data/taxonomy.js`. A module's `match(p)` function decides which papers it lists, so you can add new modules there and a matching `<button data-node="...">` in `index.html`.

## How the classification was built

`papers.js` was generated from the survey PDF: family, base policy, residual space and training regime come from Tables II–V; the correction space uses the first component listed in each row, as in Table VI. Section tags come from the citations in the body of Sections II-B to IX-A.
