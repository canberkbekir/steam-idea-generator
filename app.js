// Genre Mixer: deal genre hands (plus optional extra cards), pitch them, save them.
// Everything is stored in localStorage; share links carry a hand in the URL.
(() => {
  "use strict";

  const STORE_SETTINGS = "genreMixer.settings.v1";
  const STORE_IDEAS = "genreMixer.ideas.v1";
  const STORE_HISTORY = "genreMixer.history.v1";
  const STORE_OLD_SLOTS = "genreMixer.slots.v1"; // from the first version, migrated once
  const HISTORY_LIMIT = 50;
  const STATUSES = { idea: "Idea", prototyping: "Prototyping", dropped: "Dropped" };
  const TILTS = [-4, -1.5, 2, 4.5, -3, 1, 3.5, -2, 2.5];
  const PITCH_TEMPLATE = [
    "Core loop:",
    "",
    "Player fantasy:",
    "",
    "Hook (why these cards work together):",
    "",
    "First prototype:",
    "",
    "Biggest risk:"
  ].join("\n");

  const ICONS = {
    lock: '<svg aria-hidden="true" viewBox="0 0 24 24"><rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/></svg>',
    unlock: '<svg aria-hidden="true" viewBox="0 0 24 24"><rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 7.5-2"/></svg>',
    star: '<svg aria-hidden="true" viewBox="0 0 24 24"><path d="M12 2.5l2.9 6.1 6.6.8-4.9 4.6 1.3 6.6L12 17.3l-5.9 3.3 1.3-6.6-4.9-4.6 6.6-.8z"/></svg>',
    // One icon per card category, so card types are easy to tell apart.
    genre: '<svg aria-hidden="true" viewBox="0 0 24 24"><rect x="2" y="7" width="20" height="11" rx="4"/><path d="M7 10.5v4M5 12.5h4M15.5 11.5h.01M18 13.5h.01"/></svg>',
    theme: '<svg aria-hidden="true" viewBox="0 0 24 24"><path d="M3 20l6-10 4 6 3-4 5 8z"/><circle cx="17" cy="6" r="2"/></svg>',
    twist: '<svg aria-hidden="true" viewBox="0 0 24 24"><path d="M16 3h5v5M4 20L21 3M21 16v5h-5M15 15l6 6M4 4l5 5"/></svg>',
    emotion: '<svg aria-hidden="true" viewBox="0 0 24 24"><path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1-1.1a5.5 5.5 0 0 0-7.8 7.8L12 21.2l8.8-8.8a5.5 5.5 0 0 0 0-7.8z"/></svg>',
    mechanic: '<svg aria-hidden="true" viewBox="0 0 24 24"><circle cx="12" cy="12" r="3.5"/><path d="M12 2v3M12 19v3M4.9 4.9L7 7M17 17l2.1 2.1M2 12h3M19 12h3M4.9 19.1L7 17M17 7l2.1-2.1"/></svg>',
    art: '<svg aria-hidden="true" viewBox="0 0 24 24"><path d="M12 2a10 10 0 1 0 0 20c1.1 0 2-.9 2-2 0-.5-.2-1-.5-1.3-.3-.4-.5-.8-.5-1.3 0-1.1.9-2 2-2h2.4A5.6 5.6 0 0 0 22 9.8C22 5.5 17.5 2 12 2z"/><path d="M7.5 11.5h.01M10.5 7.5h.01M15.5 7.5h.01"/></svg>'
  };

  // ---------- helpers ----------
  const $ = (id) => document.getElementById(id);
  const el = (tag, props = {}, children = []) => {
    const node = Object.assign(document.createElement(tag), props);
    for (const child of children) if (child !== null && child !== undefined && child !== "") node.append(child);
    return node;
  };
  const icon = (name) => {
    const span = document.createElement("span");
    span.innerHTML = ICONS[name]; // constant markup only, never user data
    return span.firstChild;
  };
  const load = (key, fallback) => {
    try {
      const raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : fallback;
    } catch {
      return fallback;
    }
  };
  const save = (key, value) => {
    try {
      localStorage.setItem(key, JSON.stringify(value));
    } catch {
      toast("Could not save: browser storage is full or blocked");
    }
  };
  const debounce = (fn, ms) => {
    let t;
    return (...args) => {
      clearTimeout(t);
      t = setTimeout(() => fn(...args), ms);
    };
  };
  const newId = () => (crypto.randomUUID ? crypto.randomUUID() : `${Date.now()}-${Math.random().toString(36).slice(2)}`);
  const clamp = (n, lo, hi) => Math.min(hi, Math.max(lo, n));
  const label = (cat) => CATEGORIES[cat]?.label || cat;

  let toastTimer;
  const toast = (msg) => {
    const t = $("toast");
    t.textContent = msg;
    t.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => t.classList.remove("show"), 2200);
  };

  const copyText = async (text) => {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      const area = el("textarea", { value: text });
      area.style.position = "fixed";
      area.style.opacity = "0";
      document.body.append(area);
      area.select();
      const ok = document.execCommand("copy");
      area.remove();
      return ok;
    }
  };

  // ---------- state ----------
  const allCats = Object.keys(CATEGORIES);
  const storedSettings = load(STORE_SETTINGS, {});
  const settings = {
    genreCount: clamp(Number(storedSettings.genreCount) || 2, 2, 4),
    flags: Object.fromEntries(FLAG_KEYS.map((k) => [k, Boolean(storedSettings.flags?.[k])])),
    custom: Object.fromEntries(allCats.map((k) => [k, Array.isArray(storedSettings.custom?.[k]) ? storedSettings.custom[k] : []])),
    useBuiltIn: Object.fromEntries(allCats.map((k) => [k, storedSettings.useBuiltIn?.[k] !== false]))
  };

  const normalizeIdea = (x) => ({
    id: String(x.id),
    title: String(x.title || ""),
    notes: String(x.notes || ""),
    combo: x.combo.map((c) => ({ cat: c.cat, value: String(c.value) })),
    status: STATUSES[x.status] ? x.status : "idea",
    rating: clamp(Number(x.rating) || 0, 0, 5),
    created: Number(x.created) || Date.now(),
    updated: Number(x.updated) || Date.now()
  });
  const isIdea = (x) => x && (typeof x.id === "string" || typeof x.id === "number") && Array.isArray(x.combo) &&
    x.combo.every((c) => c && CATEGORIES[c.cat] && typeof c.value === "string");

  let ideas = load(STORE_IDEAS, []).filter(isIdea).map(normalizeIdea);
  let hist = load(STORE_HISTORY, null);
  if (!hist || !Array.isArray(hist.entries) || !hist.entries.length) {
    const oldSlots = load(STORE_OLD_SLOTS, null);
    hist = { entries: [newEntry(Array.isArray(oldSlots) ? oldSlots.filter((s) => CATEGORIES[s.cat]) : [])], index: 0 };
  }
  hist.index = clamp(hist.index, 0, hist.entries.length - 1);

  const ui = { statusFilter: "all", sort: "new", dealtAll: false, dealtOne: -1 };

  function newEntry(slots = [], extra = {}) {
    return { slots, title: "", notes: "", savedId: null, ...extra };
  }
  const current = () => hist.entries[hist.index];
  const linkedIdea = (entry = current()) => (entry.savedId ? ideas.find((i) => i.id === entry.savedId) : null);

  const persistSettings = () => save(STORE_SETTINGS, settings);
  const persistHistory = () => save(STORE_HISTORY, hist);
  const persistIdeas = () => save(STORE_IDEAS, ideas);

  // ---------- dealing ----------
  const pool = (cat) => [...new Set([...(settings.useBuiltIn[cat] ? CATEGORIES[cat].builtIn : []), ...settings.custom[cat]])];

  const pick = (cat, exclude) => {
    const all = pool(cat);
    const options = all.filter((w) => !exclude.includes(w));
    const from = options.length ? options : all;
    return from.length ? from[Math.floor(Math.random() * from.length)] : "(empty deck)";
  };

  const wantedCats = () => [...Array(settings.genreCount).fill("genre"), ...FLAG_KEYS.filter((k) => settings.flags[k])];

  // Make the entry's cards match the settings, keeping cards whose category is still wanted.
  const syncSlots = (entry) => {
    const byCat = {};
    for (const s of entry.slots) (byCat[s.cat] ||= []).push(s);
    const next = [];
    for (const cat of wantedCats()) {
      const reuse = byCat[cat]?.shift();
      if (reuse) next.push(reuse);
      else next.push({ cat, value: pick(cat, next.filter((s) => s.cat === cat).map((s) => s.value)), locked: false });
    }
    entry.slots = next;
  };

  const rerollInto = (slots, i) => {
    const s = slots[i];
    const taken = slots.filter((o, j) => j !== i && o.cat === s.cat).map((o) => o.value);
    s.value = pick(s.cat, [...taken, s.value]);
  };

  const pushEntry = (entry) => {
    hist.entries = hist.entries.slice(0, hist.index + 1);
    hist.entries.push(entry);
    if (hist.entries.length > HISTORY_LIMIT) hist.entries.splice(0, hist.entries.length - HISTORY_LIMIT);
    hist.index = hist.entries.length - 1;
  };

  const deal = () => {
    const slots = current().slots.map((s) => ({ ...s }));
    slots.forEach((s, i) => { if (!s.locked) rerollInto(slots, i); });
    pushEntry(newEntry(slots));
    persistHistory();
    ui.dealtAll = true;
    renderTable();
    renderPitch();
  };

  // Changing cards on a saved hand turns it into a new, unsaved hand.
  const detachIfLinked = () => {
    const entry = current();
    if (linkedIdea(entry)) {
      entry.savedId = null;
      toast("Hand changed: save it again to keep this version");
    }
  };

  const redrawCard = (i) => {
    const s = current().slots[i];
    if (!s) return;
    if (s.locked) {
      toast(`${label(s.cat)} card is locked`);
      return;
    }
    rerollInto(current().slots, i);
    detachIfLinked();
    persistHistory();
    ui.dealtOne = i;
    renderTable();
    renderPitch();
  };

  const toggleLock = (i) => {
    const s = current().slots[i];
    if (!s) return;
    s.locked = !s.locked;
    persistHistory();
    renderTable();
    const btn = document.querySelector(`[data-lock-index="${i}"]`);
    if (btn && document.activeElement?.dataset?.lockIndex !== undefined) btn.focus();
  };

  const go = (delta) => {
    const next = hist.index + delta;
    if (next < 0 || next >= hist.entries.length) return;
    hist.index = next;
    const entry = current();
    // A past hand may hold cards that settings no longer show; match settings to the hand.
    applySettingsFromSlots(entry.slots);
    persistHistory();
    renderControls();
    renderTable();
    renderPitch();
  };

  const applySettingsFromSlots = (slots) => {
    settings.genreCount = clamp(slots.filter((s) => s.cat === "genre").length || 2, 2, 4);
    for (const k of FLAG_KEYS) settings.flags[k] = slots.some((s) => s.cat === k);
    persistSettings();
  };

  // ---------- render: controls ----------
  const renderControls = () => {
    const seg = $("genreCount");
    seg.replaceChildren();
    for (const n of [2, 3, 4]) {
      const b = el("button", { textContent: n === 2 ? "2 genres" : String(n) });
      b.setAttribute("aria-pressed", String(settings.genreCount === n));
      b.setAttribute("aria-label", `${n} genres`);
      b.addEventListener("click", () => {
        settings.genreCount = n;
        persistSettings();
        syncSlots(current());
        detachIfLinked();
        persistHistory();
        renderControls();
        renderTable();
        renderPitch();
      });
      seg.append(b);
    }

    const flags = $("flags");
    flags.replaceChildren();
    for (const key of FLAG_KEYS) {
      const on = settings.flags[key];
      const b = el("button", { className: `flag cat-${key}` }, [icon(key), `${on ? "✓" : "+"} ${label(key)}`]);
      b.setAttribute("aria-pressed", String(on));
      b.addEventListener("click", () => {
        settings.flags[key] = !on;
        persistSettings();
        syncSlots(current());
        detachIfLinked();
        persistHistory();
        renderControls();
        renderTable();
        renderPitch();
        $("flags").querySelectorAll("button")[FLAG_KEYS.indexOf(key)]?.focus();
      });
      flags.append(b);
    }
  };

  // ---------- render: hand ----------
  const renderTable = () => {
    const entry = current();
    $("historyLabel").textContent = `Hand ${hist.index + 1} of ${hist.entries.length}`;
    $("prevBtn").disabled = hist.index === 0;
    $("nextBtn").disabled = hist.index === hist.entries.length - 1;

    const hand = $("hand");
    hand.replaceChildren();
    entry.slots.forEach((s, i) => {
      const animate = (ui.dealtAll && !s.locked) || ui.dealtOne === i;
      const card = el("div", { className: `card cat-${s.cat}${s.locked ? " locked" : ""}${animate ? " dealt" : ""}` });
      card.style.setProperty("--tilt", `${TILTS[i % TILTS.length]}deg`);
      card.style.setProperty("--lift", i % 4 === 1 || i % 4 === 2 ? "-10px" : "0px");
      card.style.setProperty("--delay", `${ui.dealtAll ? i * 60 : 0}ms`);

      const longestWord = Math.max(...s.value.split(/\s+/).map((w) => w.length));
      const size = longestWord > 12 ? " xlong" : longestWord > 9 || s.value.length > 14 ? " long" : "";
      const face = el("button", { className: "card-face" }, [
        el("span", { className: "cat" }, [icon(s.cat), label(s.cat)]),
        el("span", { className: `word${size}`, textContent: s.value }),
        el("span", { className: "hint", textContent: s.locked ? "Locked" : "Click to redraw" })
      ]);
      face.setAttribute("aria-label", `${label(s.cat)}: ${s.value}. ${s.locked ? "Locked." : "Press to redraw."}`);

      let pressTimer = null;
      let longPressed = false;
      face.addEventListener("click", () => {
        if (longPressed) { longPressed = false; return; }
        redrawCard(i);
      });
      face.addEventListener("contextmenu", (e) => {
        e.preventDefault();
        toggleLock(i);
      });
      face.addEventListener("pointerdown", (e) => {
        longPressed = false;
        if (e.pointerType !== "touch") return;
        pressTimer = setTimeout(() => {
          longPressed = true;
          if (navigator.vibrate) navigator.vibrate(15);
          toggleLock(i);
        }, 450);
      });
      for (const evt of ["pointerup", "pointerleave", "pointercancel"]) {
        face.addEventListener(evt, () => clearTimeout(pressTimer));
      }

      const lock = el("button", { className: "card-lock" }, [icon(s.locked ? "lock" : "unlock")]);
      lock.dataset.lockIndex = String(i);
      lock.setAttribute("aria-pressed", String(s.locked));
      lock.setAttribute("aria-label", `Lock ${label(s.cat)} card (${i + 1})`);
      lock.title = `Lock (${i + 1})`;
      lock.addEventListener("click", () => toggleLock(i));

      card.append(face, lock);
      if (i < 9) {
        const num = el("span", { className: "num", textContent: String(i + 1) });
        num.setAttribute("aria-hidden", "true");
        card.append(num);
      }
      hand.append(card);
    });
    ui.dealtAll = false;
    ui.dealtOne = -1;
  };

  // ---------- render: pitch ----------
  const chip = (c) => el("span", { className: `chip cat-${c.cat}`, textContent: c.value, title: label(c.cat) });

  const renderPitch = () => {
    const entry = current();
    const idea = linkedIdea(entry);
    $("pitchChips").replaceChildren(...entry.slots.map(chip));
    $("title").value = entry.title;
    $("notes").value = entry.notes;
    $("linkedBanner").hidden = !idea;
    $("saveBtn").firstChild.textContent = idea ? "Saved to deck ✓ " : "Save to my deck ";
    $("draftState").textContent = entry.title || entry.notes ? "Draft saved" : "";
  };

  const flushDraft = debounce(() => {
    persistHistory();
    const idea = linkedIdea();
    if (idea) {
      persistIdeas();
      renderIdeas();
    }
    $("draftState").textContent = idea ? "Saved to deck" : "Draft saved";
  }, 350);

  const onDraftInput = () => {
    const entry = current();
    entry.title = $("title").value;
    entry.notes = $("notes").value;
    const idea = linkedIdea(entry);
    if (idea) Object.assign(idea, { title: entry.title.trim(), notes: entry.notes.trim(), updated: Date.now() });
    $("draftState").textContent = "Saving…";
    flushDraft();
  };

  const defaultTitle = (slots) => slots.filter((s) => s.cat === "genre").map((s) => s.value).join(" × ");

  const savePitch = () => {
    const entry = current();
    if (linkedIdea(entry)) {
      toast("Already in your deck. Edits save automatically");
      return;
    }
    const now = Date.now();
    const idea = normalizeIdea({
      id: newId(),
      title: entry.title.trim() || defaultTitle(entry.slots),
      notes: entry.notes.trim(),
      combo: entry.slots,
      created: now,
      updated: now
    });
    ideas.push(idea);
    entry.savedId = idea.id;
    entry.title = idea.title;
    persistIdeas();
    persistHistory();
    renderPitch();
    renderIdeas();
    toast("Saved to your deck");
  };

  const addTemplate = () => {
    const notes = $("notes");
    if (notes.value.includes("Core loop:")) {
      toast("Template is already in your notes");
      notes.focus();
      return;
    }
    notes.value = notes.value.trim() ? `${notes.value.trimEnd()}\n\n${PITCH_TEMPLATE}` : PITCH_TEMPLATE;
    onDraftInput();
    notes.focus();
    const pos = notes.value.indexOf("Core loop:") + "Core loop:".length;
    notes.setSelectionRange(pos, pos);
  };

  // ---------- share + markdown ----------
  const shareUrl = ({ combo, title, notes }) => {
    const url = new URL(location.href);
    url.search = "";
    url.hash = "";
    for (const c of combo) url.searchParams.append(c.cat, c.value);
    if (title) url.searchParams.set("t", title);
    if (notes) url.searchParams.set("n", notes.slice(0, 2000));
    return url.toString();
  };

  const toMarkdown = ({ combo, title, notes, status, rating }) => {
    const lines = [`# ${title || defaultTitle(combo) || "Untitled"}`, ""];
    const genres = combo.filter((c) => c.cat === "genre").map((c) => c.value);
    if (genres.length) lines.push(`**Genres:** ${genres.join(" + ")}  `);
    for (const k of FLAG_KEYS) {
      const vals = combo.filter((c) => c.cat === k).map((c) => c.value);
      if (vals.length) lines.push(`**${label(k)}:** ${vals.join(", ")}  `);
    }
    if (status) lines.push(`**Status:** ${STATUSES[status]}${rating ? ` · ${"★".repeat(rating)}${"☆".repeat(5 - rating)}` : ""}  `);
    if (notes && notes.trim()) lines.push("", notes.trim());
    return lines.join("\n");
  };

  const currentAsIdea = () => {
    const entry = current();
    return { combo: entry.slots, title: entry.title.trim(), notes: entry.notes.trim() };
  };

  const copyShare = async (data) => toast((await copyText(shareUrl(data))) ? "Share link copied" : "Could not copy the link");
  const copyMarkdown = async (data) => toast((await copyText(toMarkdown(data))) ? "Markdown copied" : "Could not copy");

  // Read a shared hand from the URL, then clean the URL.
  const loadFromUrl = () => {
    const params = new URLSearchParams(location.search);
    const slots = [];
    for (const cat of allCats) {
      for (const value of params.getAll(cat).slice(0, cat === "genre" ? 4 : 1)) {
        const v = value.trim().slice(0, 80);
        if (v) slots.push({ cat, value: v, locked: false });
      }
    }
    if (!slots.length) return false;
    const genres = slots.filter((s) => s.cat === "genre");
    while (genres.length < 2) {
      const extra = { cat: "genre", value: pick("genre", genres.map((g) => g.value)), locked: false };
      genres.push(extra);
      slots.unshift(extra);
    }
    const ordered = [...slots.filter((s) => s.cat === "genre"), ...FLAG_KEYS.flatMap((k) => slots.filter((s) => s.cat === k))];
    pushEntry(newEntry(ordered, {
      title: (params.get("t") || "").slice(0, 120),
      notes: (params.get("n") || "").slice(0, 2000)
    }));
    applySettingsFromSlots(ordered);
    persistHistory();
    history.replaceState(null, "", location.pathname);
    return true;
  };

  // ---------- render: saved ----------
  const formatDate = (ts) => new Date(ts).toLocaleDateString(undefined, { year: "numeric", month: "short", day: "numeric" });

  const renderStatusFilter = () => {
    const box = $("statusFilter");
    box.replaceChildren();
    const counts = { all: ideas.length };
    for (const k of Object.keys(STATUSES)) counts[k] = ideas.filter((i) => i.status === k).length;
    for (const [key, name] of [["all", "All"], ...Object.entries(STATUSES)]) {
      const b = el("button", { textContent: `${name} ${counts[key]}` });
      b.setAttribute("aria-pressed", String(ui.statusFilter === key));
      b.addEventListener("click", () => {
        ui.statusFilter = key;
        renderIdeas();
        $("statusFilter").querySelectorAll("button")[["all", ...Object.keys(STATUSES)].indexOf(key)]?.focus();
      });
      box.append(b);
    }
  };

  const openIdea = (idea) => {
    const slots = idea.combo.map((c) => ({ ...c, locked: false }));
    pushEntry(newEntry(slots, { title: idea.title, notes: idea.notes, savedId: idea.id }));
    applySettingsFromSlots(slots);
    persistHistory();
    ui.dealtAll = true;
    renderControls();
    renderTable();
    renderPitch();
    window.scrollTo({ top: 0, behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
  };

  const renderIdeas = () => {
    renderStatusFilter();
    $("savedCount").textContent = ideas.length ? `(${ideas.length})` : "";
    const q = $("search").value.trim().toLowerCase();
    const shown = ideas
      .filter((i) => ui.statusFilter === "all" || i.status === ui.statusFilter)
      .filter((i) => !q || [i.title, i.notes, ...i.combo.map((c) => c.value)].join(" ").toLowerCase().includes(q))
      .sort((a, b) => {
        if (ui.sort === "rating") return b.rating - a.rating || b.updated - a.updated;
        if (ui.sort === "title") return a.title.localeCompare(b.title);
        return b.updated - a.updated;
      });

    const list = $("savedList");
    list.replaceChildren();
    if (!shown.length) {
      list.append(el("li", {
        className: "empty",
        textContent: ideas.length ? "No saved hands match." : "No saved hands yet. Deal a hand, write a pitch, and press Save."
      }));
      return;
    }

    for (const idea of shown) {
      const stars = el("div", { className: "stars" });
      stars.setAttribute("role", "group");
      stars.setAttribute("aria-label", "Rating");
      for (let n = 1; n <= 5; n++) {
        const b = el("button", { className: n <= idea.rating ? "on" : "" }, [icon("star")]);
        b.setAttribute("aria-label", `${n} star${n > 1 ? "s" : ""}`);
        b.setAttribute("aria-pressed", String(n === idea.rating));
        b.addEventListener("click", () => {
          idea.rating = idea.rating === n ? 0 : n;
          idea.updated = Date.now();
          persistIdeas();
          renderIdeas();
        });
        stars.append(b);
      }

      const status = el("select", { className: "status-select" });
      status.setAttribute("aria-label", `Status of ${idea.title || "idea"}`);
      for (const [k, name] of Object.entries(STATUSES)) status.append(el("option", { value: k, textContent: name, selected: idea.status === k }));
      status.addEventListener("change", () => {
        idea.status = status.value;
        idea.updated = Date.now();
        persistIdeas();
        renderIdeas();
      });

      const btn = (text, fn, cls = "") => {
        const b = el("button", { textContent: text, className: cls });
        b.addEventListener("click", fn);
        return b;
      };

      list.append(el("li", { className: `idea status-${idea.status}` }, [
        el("div", { className: "idea-head" }, [el("h3", { className: "idea-title", textContent: idea.title || "Untitled" }), stars]),
        el("div", { className: "chips" }, idea.combo.map(chip)),
        idea.notes ? el("p", { className: "idea-notes", textContent: idea.notes }) : null,
        el("div", { className: "idea-meta" }, [status, el("span", { className: "date", textContent: formatDate(idea.updated) })]),
        el("div", { className: "idea-actions" }, [
          btn("Open", () => openIdea(idea)),
          btn("Markdown", () => copyMarkdown(idea)),
          btn("Share", () => copyShare(idea)),
          btn("Delete", () => {
            if (!confirm(`Delete "${idea.title || "Untitled"}"?`)) return;
            ideas = ideas.filter((x) => x.id !== idea.id);
            persistIdeas();
            renderIdeas();
            renderPitch();
          }, "danger")
        ])
      ]));
    }
  };

  // ---------- render: deck editor ----------
  const renderPools = () => {
    const box = $("pools");
    box.replaceChildren();
    for (const [cat, def] of Object.entries(CATEGORIES)) {
      const useBuiltIn = el("input", { type: "checkbox", checked: settings.useBuiltIn[cat] });
      useBuiltIn.addEventListener("change", () => {
        settings.useBuiltIn[cat] = useBuiltIn.checked;
        persistSettings();
      });
      const area = el("textarea", { value: settings.custom[cat].join("\n"), placeholder: "Your own cards, one per line" });
      area.setAttribute("aria-label", `Your own ${def.label} cards`);
      area.addEventListener("input", () => {
        settings.custom[cat] = area.value.split("\n").map((w) => w.trim()).filter(Boolean);
        persistSettings();
      });
      box.append(el("div", { className: `pool cat-${cat}` }, [
        el("h3", { textContent: `${def.label} (${def.builtIn.length} built-in)` }),
        el("label", {}, [useBuiltIn, "Use built-in cards"]),
        area
      ]));
    }
  };

  // ---------- import / export ----------
  const exportData = () => {
    const blob = new Blob([JSON.stringify({ version: 2, ideas, custom: settings.custom }, null, 2)], { type: "application/json" });
    const a = el("a", { href: URL.createObjectURL(blob), download: `genre-mixer-${new Date().toISOString().slice(0, 10)}.json` });
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  };

  const importData = async (file) => {
    try {
      const data = JSON.parse(await file.text());
      const incoming = (Array.isArray(data) ? data : data.ideas || []).filter(isIdea).map(normalizeIdea);
      const known = new Set(ideas.map((x) => x.id));
      const added = incoming.filter((x) => !known.has(x.id));
      ideas.push(...added);
      if (data.custom) {
        for (const cat of allCats) {
          if (Array.isArray(data.custom[cat])) {
            settings.custom[cat] = [...new Set([...settings.custom[cat], ...data.custom[cat].map(String)])];
          }
        }
        persistSettings();
        renderPools();
      }
      persistIdeas();
      renderIdeas();
      toast(`Imported ${added.length} hand${added.length === 1 ? "" : "s"}`);
    } catch (err) {
      toast(`Import failed: ${err.message}`);
    }
  };

  // ---------- wiring ----------
  $("dealBtn").addEventListener("click", deal);
  $("prevBtn").addEventListener("click", () => go(-1));
  $("nextBtn").addEventListener("click", () => go(1));
  $("saveBtn").addEventListener("click", savePitch);
  $("templateBtn").addEventListener("click", addTemplate);
  $("shareBtn").addEventListener("click", () => copyShare(currentAsIdea()));
  $("mdBtn").addEventListener("click", () => copyMarkdown(currentAsIdea()));
  $("title").addEventListener("input", onDraftInput);
  $("notes").addEventListener("input", onDraftInput);
  $("search").addEventListener("input", renderIdeas);
  $("sort").addEventListener("change", (e) => { ui.sort = e.target.value; renderIdeas(); });
  $("exportBtn").addEventListener("click", exportData);
  $("importFile").addEventListener("change", (e) => {
    if (e.target.files[0]) importData(e.target.files[0]);
    e.target.value = "";
  });
  $("helpBtn").addEventListener("click", () => {
    const help = $("help");
    help.hidden = !help.hidden;
    $("helpBtn").setAttribute("aria-expanded", String(!help.hidden));
  });

  document.addEventListener("keydown", (e) => {
    const tag = e.target.tagName;
    const typing = tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT";
    if (e.key === "Escape") {
      if (typing) e.target.blur();
      return;
    }
    if (typing || e.ctrlKey || e.metaKey || e.altKey) return;

    if (e.code === "Space") {
      if (tag === "BUTTON" || tag === "SUMMARY") return; // let Space press the focused control
      e.preventDefault();
      deal();
    } else if (/^Digit[1-9]$/.test(e.code)) {
      const i = Number(e.code.slice(5)) - 1;
      if (i >= current().slots.length) return;
      e.preventDefault();
      if (e.shiftKey) redrawCard(i);
      else toggleLock(i);
    } else if (e.key === "ArrowLeft") {
      go(-1);
    } else if (e.key === "ArrowRight") {
      go(1);
    } else if (e.code === "KeyS") {
      e.preventDefault();
      savePitch();
    } else if (e.key === "?") {
      $("helpBtn").click();
    }
  });

  // ---------- start ----------
  const shared = loadFromUrl();
  syncSlots(current());
  persistHistory();
  localStorage.removeItem(STORE_OLD_SLOTS);
  ui.dealtAll = true;
  renderControls();
  renderTable();
  renderPitch();
  renderIdeas();
  renderPools();
  if (shared) toast("Loaded a shared hand");
})();
