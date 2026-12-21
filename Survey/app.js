import { initializeApp } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-app.js";
import { getAuth, onAuthStateChanged, signInAnonymously } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-auth.js";
import {
  initializeFirestore, persistentLocalCache, persistentMultipleTabManager,
  doc, getDoc, setDoc, Timestamp
} from "https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js";
import { firebaseConfig, SURVEY_ID, pages } from "./config.js";

const questions = pages.flatMap(p => p.questions);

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
// A matrix counts as answered only when every row has an answer.
const isComplete = q => q.type === "matrix"
  ? q.rows.every(r => !isEmpty(state.answers[q.id]?.[r.id]))
  : !isEmpty(state.answers[q.id]);
const fmt = v => (Array.isArray(v) ? v.join(", ") : String(v));

const state = {
  answers: {},
  meta: {},                 // createdAt, submittedAt, submitCount, status
  dismissed: new Set(),     // follow-ups the person skipped; don't nag again
  queue: [],                // follow-up popups waiting to open
  current: null
};
const controls = {};        // top-level question id -> control
let ref = null;             // Firestore doc ref, null when offline or unconfigured
let saveTimer = null;

const configured = !firebaseConfig.apiKey.startsWith("YOUR_");

/* ---------- Controls ---------- */

function buildControl(q, value, onChange) {
  const node = el("div", { class: `ctl ${q.type}` });
  let val = value;
  let sync = () => {};

  if (q.type === "rating") {
    const n = q.max || 5;
    const group = el("div", { class: "scale", role: "radiogroup", "aria-label": q.prompt, style: `--n:${n}` });
    const btns = Array.from({ length: n }, (_, i) => {
      const b = el("button", { type: "button", class: "opt", role: "radio" }, String(i + 1));
      b.addEventListener("click", () => { val = i + 1; sync(val); onChange(val); });
      group.append(b);
      return b;
    });
    sync = v => { val = v; btns.forEach((b, i) => {
      const on = v === i + 1;
      b.classList.toggle("on", on);
      b.setAttribute("aria-checked", String(on));
    }); };
    node.append(group);
    if (q.lowLabel) node.append(el("div", { class: "scale-labels" }, el("span", {}, q.lowLabel), el("span", {}, q.highLabel || "")));
  }

  else if (q.type === "choice" || q.type === "multi") {
    const multi = q.type === "multi";
    const group = el("div", { class: "chips", role: multi ? "group" : "radiogroup", "aria-label": q.prompt });
    const btns = q.options.map(o => {
      const b = el("button", { type: "button", class: "opt chip", role: multi ? null : "radio" }, o);
      b.addEventListener("click", () => {
        if (multi) {
          const cur = Array.isArray(val) ? val : [];
          val = cur.includes(o) ? cur.filter(x => x !== o) : [...cur, o];
        } else {
          val = o;
        }
        sync(val);
        onChange(val);
      });
      group.append(b);
      return b;
    });
    sync = v => { val = v; btns.forEach((b, i) => {
      const o = q.options[i];
      const on = multi ? Array.isArray(v) && v.includes(o) : v === o;
      b.classList.toggle("on", on);
      b.setAttribute(multi ? "aria-pressed" : "aria-checked", String(on));
    }); };
    node.append(group);
  }

  else if (q.type === "text") {
    const ta = el("textarea", { rows: "4", maxlength: "1000", placeholder: q.placeholder || "", "aria-label": q.prompt });
    ta.addEventListener("input", () => onChange(ta.value.trim()));
    sync = v => { ta.value = v || ""; };
    node.append(ta);
  }

  else if (q.type === "matrix") {
    const cols = q.columns || ["Yes", "No"];
    const css = `--c:${cols.length}`;
    const head = el("div", { class: "mx-head", style: css },
      el("span", { class: "mx-hl" }, q.rowLabel || ""),
      el("div", { class: "mx-cols" }, ...cols.map(c => el("span", {}, c))));
    const list = el("div", { class: "mx-rows" });
    const rowBtns = {};
    for (const r of q.rows) {
      const icon = el("span", { class: "mx-icon" });
      if (r.icon) {
        const img = el("img", { src: r.icon, alt: "", width: "40", height: "40", loading: "lazy", decoding: "async" });
        img.addEventListener("error", () => img.remove());
        icon.append(img);
      }
      const group = el("div", { class: "mx-cols", role: "radiogroup", "aria-label": r.title });
      rowBtns[r.id] = cols.map((c, i) => {
        const b = el("button", { type: "button", class: "opt mx-btn", role: "radio", "data-col": String(i), "aria-label": `${r.title}: ${c}` });
        b.addEventListener("click", () => { val = { ...val, [r.id]: c }; sync(val); onChange(val); });
        group.append(b);
        return b;
      });
      list.append(el("div", { class: "mx-row", style: css },
        el("div", { class: "mx-title" }, icon, el("h4", {}, r.title)),
        group,
        el("div", { class: "mx-body" },
          el("p", { class: "mx-desc" }, r.text || ""),
          el("div", { class: "fu", id: `fu-${q.id}-${r.id}` }))));
    }
    sync = v => {
      val = v || {};
      for (const r of q.rows) rowBtns[r.id].forEach((b, i) => {
        const on = val[r.id] === cols[i];
        b.classList.toggle("on", on);
        b.setAttribute("aria-checked", String(on));
      });
    };
    node.append(head, list);
  }

  sync(value);
  return { node, sync };
}

/* ---------- Answers and follow-ups ---------- */

function setAnswer(q, v, ask = true) {
  const prev = state.answers[q.id];
  if (isEmpty(v)) delete state.answers[q.id]; else state.answers[q.id] = v;
  $(`#q-${q.id}`)?.classList.remove("invalid");
  reconcile(q, ask && q.type !== "text", prev);
  refresh();
  scheduleSave();
}

function reconcile(q, ask, prev) {
  const v = state.answers[q.id];
  if (q.type === "matrix") {
    // Row-level follow-ups only pop up for the row that just changed.
    for (const r of q.rows) {
      const changed = prev?.[r.id] !== v?.[r.id];
      reconcileList(r.followUps, v?.[r.id], ask && changed);
    }
  } else {
    reconcileList(q.followUps, v, ask);
  }
}

function reconcileList(list, v, ask) {
  for (const f of list || []) {
    const active = !isEmpty(v) && f.when(v);
    if (active) {
      if (ask && isEmpty(state.answers[f.id]) && !state.dismissed.has(f.id)) enqueue(f);
    } else {
      clearBranch(f);
    }
  }
}

function clearBranch(f) {
  delete state.answers[f.id];
  state.dismissed.delete(f.id);
  state.queue = state.queue.filter(x => x !== f);
  (f.followUps || []).forEach(clearBranch);
}

/* ---------- Popup (bottom sheet) ---------- */

const sheet = $("#sheet");

function enqueue(f) {
  if (state.current !== f && !state.queue.includes(f)) state.queue.push(f);
  setTimeout(openNext, 280);   // let the tap register before the sheet appears
}

function openNext() {
  if (sheet.open || state.current) return;
  const f = state.queue.shift();
  if (!f) return;
  state.current = f;
  $("#sheetTitle").textContent = f.prompt;
  const c = buildControl(f, state.answers[f.id], v => setAnswer(f, v));
  $("#sheetCtl").replaceChildren(c.node);
  sheet.showModal();
  if (f.type === "text") $("textarea", c.node).focus();
}

function reopen(f) {
  state.queue.unshift(f);
  openNext();
}

sheet.addEventListener("close", () => {
  const f = state.current;
  if (f && isEmpty(state.answers[f.id])) state.dismissed.add(f.id);
  state.current = null;
  setTimeout(openNext, 150);
});
sheet.addEventListener("click", e => { if (e.target === sheet) sheet.close(); });
$("#done").addEventListener("click", () => sheet.close());
$("#skip").addEventListener("click", () => sheet.close());

/* ---------- Rendering ---------- */

function renderQuestions() {
  const host = $("#questions");
  host.replaceChildren();
  pages.forEach((p, pi) => {
    const page = el("div", { class: "page", id: `page-${pi}`, hidden: true },
      el("h2", { class: "page-title" }, p.title));
    if (p.intro) page.append(el("p", { class: "page-intro" }, p.intro));
    for (const q of p.questions) {
      const c = buildControl(q, state.answers[q.id], v => setAnswer(q, v));
      controls[q.id] = c;
      page.append(el("section", { class: "q", id: `q-${q.id}` },
        el("h3", { class: "prompt" }, q.prompt, q.required ? "" : el("small", {}, "Optional")),
        c.node,
        el("p", { class: "err" }, q.type === "matrix" ? "Please answer for every row." : "Please answer this question."),
        el("div", { class: "fu", id: `fu-${q.id}` })
      ));
    }
    host.append(page);
  });
}

function answeredIn(list, out = []) {
  for (const f of list || []) {
    if (!isEmpty(state.answers[f.id])) out.push(f);
    answeredIn(f.followUps, out);
  }
  return out;
}

function followUpItem(f) {
  const b = el("button", { type: "button", class: "fu-item", "aria-label": `Edit answer: ${f.prompt}` },
    el("span", { class: "fu-q" }, f.prompt),
    el("span", { class: "fu-a" }, fmt(state.answers[f.id])),
    el("span", { class: "fu-edit" }, "Edit"));
  b.addEventListener("click", () => reopen(f));
  return b;
}

function refresh() {
  updateNav();

  for (const q of questions) {
    if (q.type === "matrix") {
      // Follow-up answers appear under the row they belong to.
      for (const r of q.rows) {
        $(`#fu-${q.id}-${r.id}`).replaceChildren(...answeredIn(r.followUps).map(followUpItem));
      }
    } else {
      $(`#fu-${q.id}`).replaceChildren(...answeredIn(q.followUps).map(followUpItem));
    }
  }
}

function setStatus(msg, isError = false) {
  const s = $("#status");
  s.textContent = msg;
  s.classList.toggle("error", isError);
}

/* ---------- Saving ---------- */

function scheduleSave() {
  if (!ref) return;
  setStatus("Saving…");
  clearTimeout(saveTimer);
  saveTimer = setTimeout(saveNow, 700);
}

async function saveNow() {
  if (!ref) return false;
  clearTimeout(saveTimer);
  const now = Timestamp.now();
  state.meta.createdAt ||= now;
  const data = {
    answers: state.answers,
    status: state.meta.status || "draft",
    submitCount: state.meta.submitCount || 0,
    createdAt: state.meta.createdAt,
    updatedAt: now
  };
  if (state.meta.submittedAt) data.submittedAt = state.meta.submittedAt;
  try {
    await setDoc(ref, data);
    setStatus("Saved");
    return true;
  } catch (e) {
    console.error(e);
    setStatus("Couldn’t save. Check your connection and try again.", true);
    return false;
  }
}

/* ---------- Pages ---------- */

let pageIndex = -1;          // -1 = intro screen
let hasWelcome = false;

function updateNav() {
  if (pageIndex < 0) return;
  const last = pageIndex === pages.length - 1;
  $("#submit").textContent = last ? (state.meta.submitCount ? "Update answers" : "Submit") : "Next";
  $("#progressText").textContent = `Page ${pageIndex + 1} of ${pages.length}`;
  $("#fill").style.width = `${((pageIndex + 1) / pages.length) * 100}%`;
}

function showPage(i) {
  pageIndex = i;
  pages.forEach((_, k) => { $(`#page-${k}`).hidden = k !== i; });
  updateNav();
  window.scrollTo({ top: 0 });
}

function startSurvey() {
  $("#intro").hidden = true;
  $("#introActions").hidden = true;
  $("#welcome").hidden = true;
  $("#survey").hidden = false;
  $("#bar").hidden = false;
  document.body.classList.add("started");
  showPage(0);
}

function goIntro() {
  pageIndex = -1;
  $("#intro").hidden = false;
  $("#introActions").hidden = false;
  $("#welcome").hidden = !hasWelcome;
  $("#survey").hidden = true;
  $("#bar").hidden = true;
  document.body.classList.remove("started");
  window.scrollTo({ top: 0 });
}

const missingIn = list => list.filter(q => q.required && !isComplete(q));

function flagMissing(missing) {
  document.querySelectorAll(".q").forEach(s => s.classList.remove("invalid"));
  missing.forEach(q => $(`#q-${q.id}`).classList.add("invalid"));
  $(`#q-${missing[0].id}`).scrollIntoView({ behavior: "smooth", block: "center" });
}

function onPrimary() {
  if (pageIndex < pages.length - 1) {
    const missing = missingIn(pages[pageIndex].questions);
    if (missing.length) return flagMissing(missing);
    showPage(pageIndex + 1);
  } else {
    submit();
  }
}

function onBack() {
  if (pageIndex <= 0) goIntro(); else showPage(pageIndex - 1);
}

async function submit() {
  // Check every page; jump to the first one with a required question unanswered.
  for (let p = 0; p < pages.length; p++) {
    const missing = missingIn(pages[p].questions);
    if (missing.length) {
      if (p !== pageIndex) showPage(p);
      return flagMissing(missing);
    }
  }
  const prev = { ...state.meta };
  state.meta.status = "submitted";
  state.meta.submitCount = (state.meta.submitCount || 0) + 1;
  state.meta.submittedAt = Timestamp.now();
  $("#submit").disabled = true;
  const ok = ref ? await saveNow() : true;
  $("#submit").disabled = false;
  if (!ok) { state.meta = prev; return; }
  $("#survey").hidden = true;
  $("#bar").hidden = true;
  $("#thanks").hidden = false;
  window.scrollTo({ top: 0 });
  refresh();
}

/* ---------- Start up ---------- */

async function ensureUser(auth) {
  return new Promise((resolve, reject) => {
    const off = onAuthStateChanged(auth, async user => {
      off();
      if (user) return resolve(user);
      try { resolve((await signInAnonymously(auth)).user); } catch (e) { reject(e); }
    });
  });
}

async function main() {
  let welcome = "";
  if (configured) {
    try {
      const app = initializeApp(firebaseConfig);
      const user = await ensureUser(getAuth(app));
      const db = initializeFirestore(app, {
        localCache: persistentLocalCache({ tabManager: persistentMultipleTabManager() })
      });
      const r = doc(db, "surveys", SURVEY_ID, "responses", user.uid);
      const snap = await getDoc(r);
      ref = r;
      if (snap.exists()) {
        const d = snap.data();
        state.answers = d.answers || {};
        state.meta = {
          status: d.status, submitCount: d.submitCount || 0,
          createdAt: d.createdAt, submittedAt: d.submittedAt
        };
        const when = d.submittedAt?.toDate().toLocaleDateString(undefined, { day: "numeric", month: "long", year: "numeric" });
        welcome = d.status === "submitted"
          ? `Welcome back. We’ve filled in your answers from ${when}. Change anything, then update.`
          : "Welcome back. We saved where you left off.";
      }
    } catch (e) {
      console.error(e);
      ref = null;
      setStatus("Couldn’t reach the database, so answers won’t be saved.", true);
    }
  } else {
    setStatus("Demo mode: add your Firebase config in config.js to save answers.");
  }

  renderQuestions();
  refresh();

  if (welcome) {
    hasWelcome = true;
    $("#welcomeText").textContent = welcome;
    $("#welcome").hidden = false;
  }
}

$("#submit").addEventListener("click", onPrimary);
$("#back").addEventListener("click", onBack);
$("#next").addEventListener("click", startSurvey);

$("#reopen").addEventListener("click", () => {
  $("#thanks").hidden = true;
  $("#survey").hidden = false;
  $("#bar").hidden = false;
  showPage(0);
});

$("#fresh").addEventListener("click", () => {
  if (!confirm("Clear all your answers and start again?")) return;
  state.answers = {};
  state.dismissed.clear();
  state.queue = [];
  state.meta.status = "draft";
  questions.forEach(q => controls[q.id].sync(undefined));
  hasWelcome = false;
  $("#welcome").hidden = true;
  refresh();
  scheduleSave();
});

main();