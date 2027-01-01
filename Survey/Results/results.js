import { initializeApp } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-app.js";
import { getFirestore, collection, onSnapshot } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js";
// Uses the same config and questions as the survey, so charts always match the questions.
import { firebaseConfig, SURVEY_ID, pages } from "../config.js";

// The Results folder sits inside the Survey folder. Icon paths in config.js are written
// relative to the survey page, so resolve them against the Survey folder, not this one.
const SURVEY_BASE = new URL("../", import.meta.url);

/* Results-only tweaks for combining questions. The survey and its saved data are unchanged.
   For each merged question:
   - alsoCount: answers to these questions are counted as if they were answers to this one
   - extra:     adds an option that is counted when `when(answers)` is true for a response
   - hide:      questions not drawn as their own chart (they are folded in above)
   - note:      small line shown under the answer count */
const MERGES = {
  "dupr-frequency": {
    alsoCount: ["dupr-yes"],
    extra: [{ label: "No, don’t record", when: a => a["dupr-no"] === "No" }],
    hide: ["dupr-no"],
    note: "Includes people who said No to weekly recording but would record periodically. “No” means they wouldn’t record at all."
  }
};
const HIDDEN = new Set(Object.values(MERGES).flatMap(m => m.hide || []));

const $ = (sel, root = document) => root.querySelector(sel);
const el = (tag, attrs = {}, ...kids) => {
  const n = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (k === "class") n.className = v;
    else if (v !== false && v != null) n.setAttribute(k, v);
  }
  n.append(...kids);
  return n;
};
const isEmpty = v => v == null || v === "" ||
  (Array.isArray(v) && v.length === 0) ||
  (typeof v === "object" && !Array.isArray(v) && Object.keys(v).length === 0);
const pct = (n, d) => (d ? Math.round((n / d) * 100) : 0);
const plural = (n, one, many) => `${n} ${n === 1 ? one : many}`;

const app = initializeApp(firebaseConfig, "results");
const db = getFirestore(app);

let responses = [];
let mode = "submitted";

/* ---------- Chart pieces ---------- */

function barChart(items, base) {
  const max = Math.max(0, ...items.map(i => i.value));
  return el("div", { class: "r-bars" }, ...items.map(i =>
    el("div", { class: "r-brow" + (max > 0 && i.value === max ? " lead" : "") },
      el("div", { class: "r-bl" },
        el("span", {}, i.label),
        el("span", { class: "r-bv" }, `${i.value} · ${pct(i.value, base)}%`)),
      el("div", { class: "r-btrack" },
        el("div", { class: "r-bfill", style: `width:${base ? (i.value / base) * 100 : 0}%` })))));
}

function choiceChart(q, vals, options = q.options) {
  const counts = new Map(options.map(o => [o, 0]));
  vals.forEach(v => counts.set(v, (counts.get(v) || 0) + 1));   // keeps answers to old wording visible
  return barChart([...counts].map(([label, value]) => ({ label, value })), vals.length);
}

function multiChart(q, vals) {
  const counts = new Map(q.options.map(o => [o, 0]));
  vals.flat().forEach(v => counts.set(v, (counts.get(v) || 0) + 1));
  return barChart([...counts].map(([label, value]) => ({ label, value })), vals.length);
}

function ratingChart(q, vals) {
  const n = q.max || 5;
  const counts = Array(n).fill(0);
  vals.forEach(v => { if (v >= 1 && v <= n) counts[v - 1]++; });
  const avg = vals.length ? (vals.reduce((a, b) => a + Number(b), 0) / vals.length).toFixed(1) : "–";
  const peak = Math.max(1, ...counts);
  return el("div", { class: "r-rating" },
    el("p", { class: "r-avg" }, avg, el("small", {}, ` / ${n} average`)),
    el("div", { class: "r-cols", style: `--n:${n}` }, ...counts.map((c, i) =>
      el("div", { class: "r-col" },
        el("span", { class: "r-cv" }, String(c)),
        el("i", { style: `height:${Math.max(c ? 6 : 2, (c / peak) * 110)}px` }),
        el("span", { class: "r-cl" }, String(i + 1))))),
    q.lowLabel ? el("div", { class: "scale-labels" }, el("span", {}, q.lowLabel), el("span", {}, q.highLabel || "")) : "");
}

function textList(vals) {
  return el("div", { class: "r-quotes" }, ...vals.map(t => el("blockquote", { class: "quote" }, String(t))));
}

function matrixChart(q, list) {
  const cols = q.columns || ["Yes", "No"];
  const legend = el("div", { class: "r-legend" },
    ...cols.map((c, i) => el("span", {}, el("i", { class: `dot seg${i % 4}` }), c)));
  const rows = q.rows.map(r => {
    const vals = list.map(x => x.answers?.[q.id]?.[r.id]).filter(Boolean);
    const counts = cols.map(c => vals.filter(v => v === c).length);
    const total = vals.length;

    const icon = el("span", { class: "mx-icon" });
    if (r.icon) {
      const img = el("img", { src: new URL(r.icon, SURVEY_BASE).href, alt: "", width: "40", height: "40", loading: "lazy" });
      img.addEventListener("error", () => img.remove());
      icon.append(img);
    }
    const summary = cols.map((c, i) => `${counts[i]} ${c}`).join(" · ");
    const stack = el("div", { class: "r-stack", role: "img", "aria-label": `${r.title}: ${summary}` },
      ...counts.map((n, i) => {
        const w = pct(n, total);
        return n ? el("span", { class: `seg${i % 4}`, style: `width:${(n / total) * 100}%` }, w >= 12 ? String(n) : "") : "";
      }));
    return el("div", { class: "r-mrow" },
      el("div", { class: "r-mhead" }, icon, el("h4", {}, r.title)),
      stack,
      el("p", { class: "r-mtext" },
        total ? `${summary}  (${pct(counts[0], total)}% ${cols[0]})` : "No answers yet"),
      // Row follow-ups sit directly under their own game.
      ...followUps(r.followUps, list));
  });
  return el("div", { class: "r-matrix" }, legend, ...rows);
}

/* ---------- Questions ---------- */

const answersFor = (list, id) => list.map(r => r.answers?.[id]).filter(v => !isEmpty(v));

function mergedValues(q, list) {
  const m = MERGES[q.id];
  const vals = [];
  for (const r of list) {
    const a = r.answers || {};
    for (const id of [q.id, ...(m.alsoCount || [])]) if (!isEmpty(a[id])) vals.push(a[id]);
    for (const e of m.extra || []) if (e.when(a)) vals.push(e.label);
  }
  return vals;
}

const valuesFor = (q, list) => (MERGES[q.id] ? mergedValues(q, list) : answersFor(list, q.id));

function respondentsIn(q, list) {
  if (q.type !== "matrix") return valuesFor(q, list).length;
  return list.filter(r => q.rows.some(row => !isEmpty(r.answers?.[q.id]?.[row.id]))).length;
}

function chartFor(q, list) {
  const vals = valuesFor(q, list);
  const m = MERGES[q.id];
  if (q.type === "matrix") return respondentsIn(q, list) ? matrixChart(q, list) : el("p", { class: "r-none" }, "No answers yet.");
  if (!vals.length) return el("p", { class: "r-none" }, "No answers yet.");
  switch (q.type) {
    case "choice": return choiceChart(q, vals, m ? q.options.concat((m.extra || []).map(e => e.label)) : q.options);
    case "multi": return multiChart(q, vals);
    case "rating": return ratingChart(q, vals);
    case "text": return textList(vals);
    default: return el("p", { class: "r-none" }, "Unsupported question type.");
  }
}

function followUps(fList, list) {
  return (fList || []).filter(f => !HIDDEN.has(f.id)).map(f => {
    const n = respondentsIn(f, list);
    return el("div", { class: "r-fu" },
      el("h4", { class: "r-fh" }, f.prompt),
      el("p", { class: "r-n" }, plural(n, "answer", "answers")),
      MERGES[f.id]?.note ? el("p", { class: "r-n r-note" }, MERGES[f.id].note) : "",
      chartFor(f, list),
      ...followUps(f.followUps, list));
  });
}

function questionBlock(q, list) {
  const n = respondentsIn(q, list);
  const below = q.type === "matrix" ? [] : followUps(q.followUps, list);
  return el("section", { class: "q rq" },
    el("h3", { class: "prompt" }, q.prompt),
    el("p", { class: "r-n" }, plural(n, "response", "responses")),
    chartFor(q, list),
    ...below);
}

/* ---------- Page ---------- */

function buildNav() {
  $("#pnav").replaceChildren(...pages.map((p, i) => el("a", { href: `#rp-${i}` }, p.title)));
}

function render() {
  const submitted = responses.filter(r => r.status === "submitted");
  const drafts = responses.length - submitted.length;
  const list = mode === "submitted" ? submitted : responses;

  $("#stats").replaceChildren(
    el("div", { class: "stat hero" }, el("b", {}, String(submitted.length)), el("span", {}, "Submitted")),
    el("div", { class: "stat" }, el("b", {}, String(drafts)), el("span", {}, "In progress")));

  const latest = Math.max(0, ...responses.map(r => r.updatedAt?.toMillis?.() || 0));
  $("#updated").textContent = latest
    ? `Live · last response ${new Date(latest).toLocaleString(undefined, { day: "numeric", month: "short", hour: "numeric", minute: "2-digit" })}`
    : "Live";

  if (!list.length) {
    $("#report").replaceChildren(el("p", { class: "r-empty" },
      mode === "submitted" ? "No submitted responses yet. Switch to “Include in progress” to see partial ones." : "No responses yet."));
    return;
  }

  $("#report").replaceChildren(...pages.map((p, i) =>
    el("section", { class: "rpage", id: `rp-${i}` },
      el("h2", { class: "page-title" }, p.title),
      ...p.questions.map(q => questionBlock(q, list)))));
}

/* ---------- Live data ---------- */

$("#report").replaceChildren(el("p", { class: "r-empty" }, "Loading…"));

onSnapshot(
  collection(db, "surveys", SURVEY_ID, "responses"),
  snap => { responses = snap.docs.map(d => d.data()); render(); },
  err => {
    console.error(err);
    $("#report").replaceChildren(el("p", { class: "r-empty" },
      err.code === "permission-denied"
        ? "Results can’t be read yet. Publish the updated firestore.rules in the Firebase console."
        : "Couldn’t load results. Check your connection."));
  });

document.querySelectorAll("[data-mode]").forEach(b => b.addEventListener("click", () => {
  mode = b.dataset.mode;
  document.querySelectorAll("[data-mode]").forEach(x => {
    const on = x === b;
    x.classList.toggle("on", on);
    x.setAttribute("aria-pressed", String(on));
  });
  render();
}));

buildNav();