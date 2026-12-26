/* Front Desk English v4 - 3-Tab Obsidian UI with smooth sliding tabs, illustrated 4-episode rounds & vocab-woven listening */
(() => {
  const Store = window.FDStore;
  const AudioCtl = window.FDAudio;

  const TAB_NAME = {
    u01: "Đặt phòng",
    u02: "Nhận phòng",
    u03: "Đánh vần",
    u04: "Chỉ đường",
    u05: "Yêu cầu phòng",
    u06: "Phàn nàn",
    u07: "Khẩn cấp",
    u08: "Trả phòng"
  };

  let DATA = null;
  let route = { tab: "vocab" }; // vocab | listen | speak
  let shellMounted = false;

  const S = {
    // Từ vựng (giống roots.js + anki.js)
    vocKind: "word",      // mix | word | colloc | custom
    vocSel: "u01",        // u01..u08
    vocWay: "flip",       // flip | type
    vocAllMode: false,
    vocPane: "list",      // list | quiz | nato
    vocHideMean: false,
    vocQueue: [],
    vocFlipped: false,
    vocTyped: "",
    vocTypeRes: null,
    vocHint: false,
    qzQueue: [],
    qzPick: null,
    openMixSets: {},
    speller: "",

    // Luyện nghe (giống nghe.js: 4 bài / đợt, mặc định ẩn dịch cho thoáng)
    listenRound: 1,       // 1..4
    listenId: "u01-d1",
    listenPane: "lines",  // lines | quiz
    listenHide: false,
    listenVi: false,
    listenPeek: {},
    listenLastHit: {},    // { [term]: index in hits[] }
    listenQuizPicked: {},
    dState: { time: 0, duration: 0, paused: true, index: -1, loopIndex: -1 },

    // Luyện nói (phản xạ quầy)
    speakUnit: "u01",
    speakIdx: 0,
    speakMode: "self",    // self | choice
    speakHideGuest: false,
    speakHint: false,
    speakRevealed: false,
    speakPicked: null
  };

  let dPlayer = null;
  let playingUrl = null;
  let toastTimer = 0;

  const IC = {
    brand: '<svg width="32" height="32" viewBox="0 0 512 512" aria-hidden="true"><defs><radialGradient id="lb-bg" cx="30%" cy="22%" r="85%"><stop offset="0%" stop-color="#27272a"/><stop offset="100%" stop-color="#141416"/></radialGradient><linearGradient id="lb-br" x1="20%" y1="15%" x2="85%" y2="88%"><stop offset="0%" stop-color="#fde68a"/><stop offset="52%" stop-color="#f59e0b"/><stop offset="100%" stop-color="#b45309"/></linearGradient></defs><rect width="512" height="512" rx="116" fill="url(#lb-bg)"/><path d="M152 374V224a104 104 0 0 1 208 0v150" fill="none" stroke="#fafaf9" stroke-width="36" stroke-linecap="butt"/><path d="M116 374h280" fill="none" stroke="#fafaf9" stroke-width="30" stroke-linecap="round"/><circle cx="256" cy="248" r="40" fill="url(#lb-br)"/></svg>',
    book: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 19.5v-15A2.5 2.5 0 0 1 6.5 2H20v20H6.5a2.5 2.5 0 0 1 0-5H20"/></svg>',
    ear: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 18v-6a9 9 0 0 1 18 0v6"/><path d="M21 19a2 2 0 0 1-2 2h-1a2 2 0 0 1-2-2v-3a2 2 0 0 1 2-2h3zM3 19a2 2 0 0 0 2 2h1a2 2 0 0 0 2-2v-3a2 2 0 0 0-2-2H3z"/></svg>',
    mic: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/></svg>',
    spk: '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><path d="M15.54 8.46a5 5 0 0 1 0 7.07"/><path d="M19.07 4.93a10 10 0 0 1 0 14.14"/></svg>',
    play: '<svg width="24" height="24" viewBox="0 0 24 24" fill="currentColor"><path d="M8 5.2v13.6a.8.8 0 0 0 1.2.7l10.6-6.8a.8.8 0 0 0 0-1.4L9.2 4.5A.8.8 0 0 0 8 5.2z"/></svg>',
    pause: '<svg width="24" height="24" viewBox="0 0 24 24" fill="currentColor"><rect x="6" y="4.5" width="4.2" height="15" rx="1.4"/><rect x="13.8" y="4.5" width="4.2" height="15" rx="1.4"/></svg>',
    prev: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M18 6l-7 6 7 6zM6.5 6v12"/></svg>',
    next: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M6 6l7 6-7 6zM17.5 6v12"/></svg>',
    loop: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M17 3l3 3-3 3M4 11V9.5A3.5 3.5 0 0 1 7.5 6H20M7 21l-3-3 3-3M20 13v1.5a3.5 3.5 0 0 1-3.5 3.5H4"/></svg>',
    check: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M6.5 12.5l3.8 3.8 7.2-8"/></svg>',
    sun: '<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M4.93 19.07l1.41-1.41M17.66 6.34l1.41-1.41"/></svg>',
    moon: '<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z"/></svg>',
    gear: '<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09a1.65 1.65 0 0 0-1-1.51 1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09a1.65 1.65 0 0 0 1.51-1 1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33h.01a1.65 1.65 0 0 0 .99-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82v.01a1.65 1.65 0 0 0 1.51.99H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/></svg>',
    trash: '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 6h18"/><path d="M8 6V4h8v2"/><path d="M19 6l-1 14H6L5 6"/></svg>'
  };

  /* Smart term regex ported from Obsidian nghe.js (matches verb inflections & placeholders) */
  const IRR = {
    put: "put|puts|putting", get: "get|gets|got|getting", take: "take|takes|took|taken|taking",
    make: "make|makes|made|making", have: "have|has|had|having", do: "do|does|did|done|doing",
    bring: "bring|brings|brought|bringing", keep: "keep|keeps|kept|keeping",
    hold: "hold|holds|held|holding", set: "set|sets|setting", send: "send|sends|sent|sending",
    leave: "leave|leaves|left|leaving", pay: "pay|pays|paid|paying",
    read: "read|reads|reading", speak: "speak|speaks|spoke|speaking",
    catch: "catch|catches|caught|catching", go: "go|goes|went|gone|going"
  };

  function escRe(s) {
    return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  }

  function tokenPattern(tok, isFirst) {
    const t = tok.toLowerCase();
    if (t === "someone") return "(?:you|me|him|her|them|us|someone|a\\s+guest)";
    if (t === "something") return "(?:[\\w']+(?:\\s+[\\w']+){0,2})";
    if (!isFirst && t === "a") return "(?:a|an|my|your|the|his|her)";
    if (!isFirst && t === "your") return "(?:your|my|our|their|his|her)";
    if (IRR[t]) return `(?:${IRR[t]})`;
    const safe = escRe(t);
    if (t.length >= 4 && /^[a-z-]+$/.test(t)) {
      const noE = t.endsWith("e") ? `|${escRe(t.slice(0, -1))}ing` : "";
      return `(?:${safe}(?:s|es|d|ed|ing)?${noE})`;
    }
    return safe;
  }

  function buildTermRegex(terms) {
    const cleaned = (terms || [])
      .map((t) => String(t || "").replace(/\.\.\./g, "").trim())
      .filter((t) => t.length >= 3)
      .sort((a, b) => b.length - a.length);
    if (!cleaned.length) return null;
    const parts = cleaned.map((phrase) => {
      const toks = phrase.split(/\s+/);
      return toks.map((tk, i) => tokenPattern(tk, i === 0)).join("\\s+");
    });
    return new RegExp(`\\b(${parts.join("|")})\\b`, "gi");
  }

  function termHitIndices(lines, term) {
    const re = buildTermRegex([term]);
    if (!re) return [];
    const hits = [];
    lines.forEach((ln, i) => {
      re.lastIndex = 0;
      if (re.test(ln.en)) hits.push(i);
    });
    return hits;
  }

  function esc(s) {
    return String(s ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function mm(sec) {
    const t = Math.max(0, Math.floor(sec || 0));
    return `${Math.floor(t / 60)}:${String(t % 60).padStart(2, "0")}`;
  }

  function toast(msg) {
    const el = document.getElementById("toast");
    if (!el) return;
    el.textContent = msg;
    el.classList.add("is-show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.remove("is-show"), 2000);
  }

  function applyTheme() {
    const dark = Store.get().theme === "dark";
    document.documentElement.setAttribute("data-theme", dark ? "dark" : "light");
    document.getElementById("meta-theme-color")?.setAttribute("content", dark ? "#161618" : "#ffffff");
    const btn = document.querySelector("[data-toggle-theme]");
    if (btn) btn.innerHTML = dark ? IC.sun : IC.moon;
  }

  function getUnit(uid) {
    return DATA.units.find((u) => u.id === uid) || DATA.units[0];
  }

  function shuffle(arr, seed) {
    const out = arr.slice();
    let h = 2166136261;
    for (let i = 0; i < seed.length; i += 1) {
      h ^= seed.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    for (let i = out.length - 1; i > 0; i -= 1) {
      h = Math.imul(h ^ (h >>> 15), 2246822507);
      const j = (h >>> 0) % (i + 1);
      [out[i], out[j]] = [out[j], out[i]];
    }
    return out;
  }

  function highlightInSentence(text, word) {
    const safe = esc(text);
    const re = buildTermRegex([word]);
    if (!re) return safe;
    return safe.replace(re, '<mark class="rt-ex-hl">$1</mark>');
  }

  function highlightDialogue(text, terms) {
    const safe = esc(text);
    const re = buildTermRegex(terms);
    if (!re) return safe;
    return safe.replace(re, "<em>$1</em>");
  }

  /* ==================== DATA HELPERS ==================== */

  function allDialogues() {
    const out = [];
    for (const u of DATA.units) {
      u.dialogues.forEach((d, idx) => {
        out.push({
          ...d,
          unitId: u.id,
          unitName: TAB_NAME[u.id],
          levelKey: idx === 0 ? "a2" : "b1",
          levelBadge: idx === 0 ? "A2" : "B1",
          levelLbl: idx === 0 ? "Cơ bản A2" : "Thực chiến B1"
        });
      });
    }
    return out;
  }

  function wordLookupMap() {
    const map = new Map();
    for (const u of DATA.units) {
      for (const v of u.vocab) map.set(v.w.toLowerCase(), v.vi);
      for (const c of u.collocations) map.set(c.phrase.toLowerCase(), c.vi);
    }
    return map;
  }

  function cardsForSet(kind, uid) {
    if (kind === "custom") {
      return Store.get().myWords.map((mw) => ({
        id: mw.id, kind: "custom", en: mw.w, ipa: "", vi: mw.vi,
        note: mw.note, trap: "", ex: "", ex_vi: "", audio: "", ex_audio: ""
      }));
    }
    const u = getUnit(uid);
    if (kind === "word") {
      return u.vocab.map((v) => ({
        id: v.id, kind: "word", pos: v.pos, en: v.w, ipa: v.ipa, vi: v.vi,
        note: v.note, trap: "", ex: v.ex, ex_vi: v.ex_vi, audio: v.audio, ex_audio: v.ex_audio
      }));
    }
    return u.collocations.map((c) => ({
      id: c.id, kind: "colloc", pos: c.pattern, en: c.phrase, ipa: "", vi: c.vi,
      note: "", trap: c.avoid, ex: c.ex, ex_vi: c.ex_vi, audio: c.audio, ex_audio: c.ex_audio,
      gap_sentence: c.gap_sentence, answer: c.answer, options: c.options
    }));
  }

  function allStudyCards() {
    const out = [];
    for (const u of DATA.units) {
      for (const c of cardsForSet("word", u.id)) out.push({ ...c, unitId: u.id, setName: TAB_NAME[u.id] });
      for (const c of cardsForSet("colloc", u.id)) out.push({ ...c, unitId: u.id, setName: TAB_NAME[u.id] });
    }
    for (const c of cardsForSet("custom", "custom")) out.push({ ...c, unitId: "custom", setName: "Tự thêm" });
    return out;
  }

  function learnedMixSets() {
    const sets = [];
    for (const u of DATA.units) {
      const st = Store.getUnitSteps(u.id);
      if (st.vocab) {
        sets.push({
          key: `word:${u.id}`, kind: "word", kindShort: "Từ", unitId: u.id,
          name: TAB_NAME[u.id], cards: cardsForSet("word", u.id)
        });
      }
      if (st.colloc) {
        sets.push({
          key: `colloc:${u.id}`, kind: "colloc", kindShort: "Cụm", unitId: u.id,
          name: TAB_NAME[u.id], cards: cardsForSet("colloc", u.id)
        });
      }
    }
    const custom = cardsForSet("custom", "custom");
    if (custom.length) {
      sets.push({ key: "custom:my", kind: "custom", kindShort: "Tự thêm", unitId: "custom", name: "Từ ngoài quầy", cards: custom });
    }
    return sets;
  }

  function totalDueCount() {
    return allStudyCards().filter((c) => Store.isDue(c.id)).length;
  }

  function currentVocabScope() {
    if (S.vocKind === "mix") {
      const sets = learnedMixSets();
      if (sets.length) return sets.flatMap((s) => s.cards);
      return allStudyCards().filter((c) => Store.isDue(c.id));
    }
    return cardsForSet(S.vocKind, S.vocSel);
  }

  function buildVocabQueue() {
    const scope = currentVocabScope();
    const st = Store.get();
    let pool = S.vocAllMode ? scope.slice() : scope.filter((c) => !Store.isOff(c.id));
    if (S.vocKind === "mix" && !S.vocAllMode) {
      pool = pool.filter((c) => Store.isDue(c.id));
    }
    pool.sort((a, b) => {
      const la = st.srs[a.id]?.lapses || 0;
      const lb = st.srs[b.id]?.lapses || 0;
      if (lb !== la) return lb - la;
      return (Store.isDue(a.id) ? 0 : 1) - (Store.isDue(b.id) ? 0 : 1);
    });
    S.vocQueue = pool.map((c) => c.id);
    S.vocFlipped = false;
    S.vocTyped = "";
    S.vocTypeRes = null;
    S.vocHint = false;
  }

  function buildQuizQueue() {
    if (S.vocKind !== "colloc") { S.qzQueue = []; S.qzPick = null; return; }
    const cols = getUnit(S.vocSel).collocations.filter((c) => !Store.isOff(c.id));
    const base = cols.length ? cols : getUnit(S.vocSel).collocations;
    S.qzQueue = shuffle(base, `${S.vocSel}-${Store.todayStr()}`).map((c) => ({
      ...c,
      opts: shuffle(c.options, c.id)
    }));
    S.qzPick = null;
  }

  function stopDialogue() {
    if (dPlayer) { dPlayer.destroy(); dPlayer = null; }
    S.dState = { time: 0, duration: 0, paused: true, index: -1, loopIndex: -1 };
  }

  function loadDialogueById(did, autoplay = false) {
    stopDialogue();
    const list = allDialogues();
    const d = list.find((x) => x.id === did) || list[0];
    S.listenId = d.id;
    S.listenRound = d.round || 1;
    S.listenPeek = {};
    S.listenLastHit = {};
    dPlayer = AudioCtl.createDialogueController();
    const speed = Store.get().speed || 1;
    S.dState = { time: 0, duration: d.duration || 0, paused: true, index: -1, loopIndex: -1 };
    dPlayer.load(d.audio, d.lines, speed, (st) => {
      const prevIdx = S.dState.index;
      const prevPaused = S.dState.paused;
      const prevLoop = S.dState.loopIndex;
      S.dState = {
        time: st.time,
        duration: st.duration || d.duration || 0,
        paused: st.paused,
        index: st.index,
        loopIndex: st.loopIndex
      };
      syncDialogueDom(prevIdx !== st.index, prevPaused !== st.paused, prevLoop !== st.loopIndex);
    });
    if (autoplay) dPlayer.toggle();
  }

  function syncDialogueDom(idxChg, pChg, lChg) {
    const ds = S.dState;
    const fill = document.getElementById("ng-fill");
    const now = document.getElementById("ng-now");
    const dur = document.getElementById("ng-dur");
    if (fill && ds.duration > 0) fill.style.width = `${Math.min(100, (ds.time / ds.duration) * 100)}%`;
    if (now) now.textContent = mm(ds.time);
    if (dur && ds.duration > 0) dur.textContent = mm(ds.duration);
    if (pChg) {
      const pb = document.getElementById("ng-play-btn");
      if (pb) {
        pb.innerHTML = ds.paused ? IC.play : IC.pause;
        pb.setAttribute("aria-label", ds.paused ? "Phát" : "Tạm dừng");
      }
    }
    if (lChg) {
      document.getElementById("ng-loop-btn")?.classList.toggle("is-on", ds.loopIndex >= 0);
    }
    if (idxChg) {
      const box = document.getElementById("ng-box");
      if (box) {
        box.querySelectorAll(".ng-ln").forEach((el) => {
          const i = Number(el.dataset.lineIdx);
          const on = i === ds.index;
          el.classList.toggle("is-on", on);
          if (on) {
            const top = el.offsetTop - box.offsetTop;
            if (top < box.scrollTop + 44 || top + el.offsetHeight > box.scrollTop + box.clientHeight - 56) {
              box.scrollTo({ top: Math.max(0, top - 96), behavior: "smooth" });
            }
          }
        });
      }
    }
  }

  /* ==================== CLOCK & RING RENDERERS ==================== */

  function ringHtml(on, attrs = "", big = false) {
    return `<button class="rt-ring ${on ? "is-on" : ""} ${big ? "is-big" : ""}" ${attrs} aria-pressed="${on}">${IC.check}</button>`;
  }

  function clockHtml(clk, sm = false) {
    if (!clk) return "";
    if (clk.due > 0) {
      if (sm) return `<span class="rt-clk-dot" title="Còn ${clk.due} thẻ cần ôn hôm nay"></span>`;
      return `<span class="rt-clk is-due" title="Còn ${clk.due} thẻ cần ôn hôm nay">${clk.due}</span>`;
    }
    const deg = Math.round(clk.pct * 360);
    const tip = clk.empty ? "Đã học" : `${clk.k === 1 ? "Ngày mai" : `${clk.k} ngày nữa`} ôn lại`;
    return `<span class="rt-clk is-pie ${sm ? "is-sm" : ""} ${clk.soon ? "is-soon" : ""}" style="--clk-deg:${deg}deg" title="${esc(tip)}"></span>`;
  }

  /* ==================== TAB 1: TỪ VỰNG ==================== */

  function renderPlan() {
    const allIds = allStudyCards().map((c) => c.id);
    const plan = Store.buildPlan(allIds);
    const top = Math.max(1, ...plan.days);
    const now = new Date();
    const barsHtml = plan.days.map((n, i) => {
      const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() + i);
      const cls = i === 0 ? "is-now" : n > 0 ? "is-has" : "";
      const h = n ? Math.max(10, Math.round(62 * Math.sqrt(n / top))) : 2;
      const wd = i === 0 ? "Nay" : (d.getDay() ? `T${d.getDay() + 1}` : "CN");
      const dm = d.getDate() === 1 ? `${d.getDate()}/${d.getMonth() + 1}` : String(d.getDate());
      return `
        <div class="rt-pl-b ${cls}" title="${dm}: ${n} thẻ">
          <div class="rt-pl-n">${n || ""}</div>
          <div class="rt-pl-i" style="height:${h}px"></div>
          <div class="rt-pl-d">${wd}</div>
          <div class="rt-pl-dt">${dm}</div>
        </div>
      `;
    }).join("");

    const [vung, dang, can] = plan.tiers;
    const tot = vung + dang + can;
    const due0 = plan.days[0] || 0;
    const nextSum = plan.days.slice(1).reduce((a, b) => a + b, 0);

    return `
      <div class="rt-plan">
        <div class="rt-pl-c">
          <div class="rt-tra-h">Lịch ôn 14 ngày tới</div>
          <div class="rt-pl-bars">${barsHtml}</div>
          <div class="rt-pl-s">${due0 ? `Hôm nay ${due0} thẻ` : "Hôm nay hết thẻ"}${nextSum ? `, 13 ngày tới ${nextSum} thẻ.` : "."}</div>
        </div>
        <div class="rt-pl-c">
          <div class="rt-tra-h">Độ vững từ đang ôn</div>
          <div class="rt-pl-hero">
            <span class="rt-pl-big">${vung}</span>
            <span class="rt-pl-unit">/ ${tot} từ vững</span>
          </div>
          <div class="rt-pl-stack">
            ${vung ? `<div class="rt-pl-st is-ok" style="flex:${vung}"></div>` : ""}
            ${dang ? `<div class="rt-pl-st is-mid" style="flex:${dang}"></div>` : ""}
            ${can ? `<div class="rt-pl-st is-now" style="flex:${can}"></div>` : ""}
          </div>
          <div class="rt-pl-leg">
            <div class="rt-pl-li"><span class="rt-pl-dot is-ok"></span>Vững (≥7 ngày) <b>${vung}</b></div>
            <div class="rt-pl-li"><span class="rt-pl-dot is-mid"></span>Đang nhớ <b>${dang}</b></div>
            <div class="rt-pl-li"><span class="rt-pl-dot is-now"></span>Cần ôn <b>${can}</b></div>
          </div>
        </div>
      </div>
    `;
  }

  function renderVocabLeft() {
    const byId = Object.fromEntries(allStudyCards().map((c) => [c.id, c]));
    const cur = S.vocQueue.length ? byId[S.vocQueue[0]] : null;
    const countLabel = S.vocQueue.length ? `Còn ${S.vocQueue.length}` : "";

    let stageHtml = "";
    let footHtml = "";

    if (!cur) {
      const emptyMsg = S.vocKind === "mix"
        ? (learnedMixSets().length ? "Hôm nay đã ôn hết thẻ đến hạn" : "Chưa có bộ nào được đánh dấu đã học")
        : S.vocKind === "custom"
          ? "Chưa có từ ngoài quầy nào"
          : "Xong lượt ôn bộ này";
      const subMsg = S.vocKind === "mix" && !learnedMixSets().length
        ? "Mở một bộ bên Từ cốt lõi hoặc Collocation rồi bấm vòng tròn đã học, hệ thống sẽ tự gom vào đây."
        : "Bạn có thể chuyển sang nghe bài hội thoại dùng chính các từ này cho quen tai.";
      const matchDid = (S.vocKind === "word" || S.vocKind === "colloc") ? `${S.vocSel}-d1` : "";
      stageHtml = `
        <div class="ak-msg">
          <div class="ak-msg-t">${emptyMsg}</div>
          <div class="ak-msg-s">${subMsg}</div>
          <div class="ak-msg-acts">
            ${matchDid ? `<button class="ak-more" data-jump-listen="${esc(matchDid)}">Nghe bài dùng từ này</button>` : ""}
            ${S.vocKind !== "custom" ? `<button class="ak-more ${matchDid ? "is-sec" : ""}" data-voc-all="1">${S.vocKind === "mix" && !learnedMixSets().length ? "Mở Từ cốt lõi" : "Ôn lại cả bộ"}</button>` : ""}
          </div>
        </div>
      `;
    } else if (S.vocWay === "flip") {
      const nextIvl = Store.formatInterval(Store.nextGoodInterval(cur.id));
      stageHtml = `
        <div class="ak-stage" data-v-flip="1">
          <div class="ak-word">${esc(cur.en)}</div>
          ${S.vocFlipped ? `
            <div class="ak-ans">
              <div class="ak-mean">${esc(cur.vi)}</div>
              ${cur.pos ? `<span class="ak-tag">${esc(cur.pos)}</span>` : ""}
              ${cur.trap ? `<div class="ak-tag is-trap">${esc(cur.trap)}</div>` : ""}
              ${cur.note ? `<div class="ak-msg-s" style="margin:0">${esc(cur.note)}</div>` : ""}
              ${cur.ex ? `
                <div class="ak-lit">
                  <button class="ak-spk ${playingUrl === cur.ex_audio ? "is-playing" : ""}" data-play="${esc(cur.ex_audio)}" data-say="${esc(cur.ex)}" aria-label="Nghe câu mẫu">${IC.spk}</button>
                  <div>
                    <div class="ak-lit-en">${highlightInSentence(cur.ex, cur.en)}</div>
                    <div class="ak-lit-vi">${esc(cur.ex_vi)}</div>
                  </div>
                </div>
              ` : ""}
            </div>
          ` : ""}
        </div>
      `;
      footHtml = S.vocFlipped ? `
        <div class="ak-foot">
          <div class="ak-rate">
            <button class="ak-e e1" data-v-grade="0">
              <span class="ak-el">Quên</span>
              <span class="ak-iv">lặp lại</span>
              <span class="ak-kbd">1</span>
            </button>
            <button class="ak-e e3" data-v-grade="1">
              <span class="ak-el">Nhớ</span>
              <span class="ak-iv">${esc(nextIvl)}</span>
              <span class="ak-kbd">2</span>
            </button>
          </div>
        </div>
      ` : `
        <div class="ak-foot">
          <button class="ak-show" data-v-flip="1">Hiện đáp án <span class="ak-kbd">Space</span></button>
        </div>
      `;
    } else {
      const res = S.vocTypeRes;
      const hint = S.vocHint
        ? cur.en.split(" ").map((p) => p[0] + "_".repeat(Math.max(1, p.length - 1))).join(" ")
        : "";
      stageHtml = `
        <form id="v-type-form" class="rt-go-s">
          <div class="rt-go-q">${esc(cur.vi)}</div>
          ${cur.note ? `<div class="ak-msg-s" style="margin:0">${esc(cur.note)}</div>` : ""}
          <input class="rt-go-i ${res ? (res.ok ? "is-ok" : "is-wrong") : ""}" id="v-type-input"
            autocomplete="off" autocapitalize="off" spellcheck="false"
            placeholder="Gõ tiếng Anh..." value="${esc(S.vocTyped)}" ${res ? "disabled" : ""}>
          ${hint && !res ? `<div style="font-size:18px;font-weight:700;letter-spacing:0.06em;color:var(--dv-now)">${esc(hint)}</div>` : ""}
          ${res ? `
            <div style="display:flex;align-items:center;gap:8px">
              <span style="font-size:22px;font-weight:800;color:${res.ok ? "var(--dv-done)" : "var(--dv-now)"}">${esc(cur.en)}</span>
              <button class="ak-spk" type="button" data-play="${esc(cur.audio)}" data-say="${esc(cur.en)}" aria-label="Nghe">${IC.spk}</button>
            </div>
            ${cur.ex ? `<div class="ak-lit"><div class="ak-lit-en">${highlightInSentence(cur.ex, cur.en)}</div></div>` : ""}
          ` : ""}
        </form>
      `;
      footHtml = `
        <div class="ak-foot">
          <div class="rt-go-f">
            ${res
              ? `<button class="ak-show" data-v-type-next="1">Từ tiếp <span class="ak-kbd">Enter</span></button>`
              : `<button class="rt-go-b" type="button" data-v-hint="1">Gợi ý</button>
                 <button class="ak-show" type="submit" form="v-type-form">Kiểm tra <span class="ak-kbd">Enter</span></button>`
            }
          </div>
        </div>
      `;
    }

    return `
      <div class="ak" tabindex="0">
        <div class="ak-head">
          <div class="ak-ttl">
            <div class="ak-seg">
              <button class="${S.vocWay === "flip" ? "is-on" : ""}" data-v-way="flip">Lật thẻ</button>
              <button class="${S.vocWay === "type" ? "is-on" : ""}" data-v-way="type">Gõ từ</button>
            </div>
          </div>
          ${S.vocKind !== "custom" ? `<button class="ak-all ${S.vocAllMode ? "is-on" : ""}" data-voc-all-toggle="1">Ôn cả bộ</button>` : ""}
          ${cur ? `<button class="ak-spk ${playingUrl === cur.audio ? "is-playing" : ""}" data-play="${esc(cur.audio)}" data-say="${esc(cur.en)}" aria-label="Nghe phát âm">${IC.spk}</button>` : ""}
          <div class="ak-cnt">${countLabel}</div>
        </div>
        ${stageHtml}
        ${footHtml}
      </div>
    `;
  }

  function renderWordRows(cards) {
    return cards.map((c) => {
      const off = Store.isOff(c.id);
      const subHtml = c.kind === "word"
        ? (c.ex ? highlightInSentence(c.ex, c.en) : esc(c.note || ""))
        : c.kind === "colloc"
          ? (c.ex ? highlightInSentence(c.ex, c.en) : esc(c.trap || ""))
          : esc(c.note || "");
      return `
        <div class="rt-w ${off ? "is-off" : ""}" data-toggle-off="${esc(c.id)}" title="Bấm để bật hoặc tắt ôn từ này">
          <div class="rt-wt">
            <span class="rt-ck" aria-hidden="true"></span>
            <div class="rt-word">${esc(c.en)}</div>
            <div class="rt-vi">${esc(c.vi)}</div>
            <button class="rt-spk ${playingUrl === c.audio ? "is-playing" : ""}" data-play="${esc(c.audio)}" data-say="${esc(c.en)}" aria-label="Nghe ${esc(c.en)}">${IC.spk}</button>
            ${c.kind === "custom" ? `<button class="rt-spk" data-del-custom="${esc(c.id)}" aria-label="Xóa">${IC.trash}</button>` : ""}
          </div>
          ${subHtml ? `<div class="rt-f">${subHtml}</div>` : ""}
        </div>
      `;
    }).join("");
  }

  function renderCollocQuizPane() {
    if (!S.qzQueue.length) {
      return `
        <div class="rt-qz">
          <div class="rt-qz-cau">Xong lượt điền cụm</div>
          <button class="rt-srcb is-on" data-qz-restart="1" style="height:36px;padding:0 18px">Làm lượt mới</button>
        </div>
      `;
    }
    const q = S.qzQueue[0];
    const done = S.qzPick !== null;
    const shown = done ? q.gap_sentence.replace("___", q.answer) : q.gap_sentence.replace("___", "____");
    return `
      <div class="rt-qz">
        <div class="rt-qz-n">Còn ${S.qzQueue.length}</div>
        <div class="rt-qz-cau">${esc(shown)}</div>
        <div class="rt-qz-goi">${esc(q.vi)}</div>
        <div class="rt-qz-o">
          ${q.opts.map((opt) => {
            const cls = done ? (opt === q.answer ? "is-ok" : opt === S.qzPick ? "is-no" : "") : "";
            return `<button class="rt-qz-b ${cls}" data-qz-pick="${esc(opt)}" ${done ? "disabled" : ""}>${esc(opt)}</button>`;
          }).join("")}
        </div>
        ${done ? `<div class="ak-msg-s" style="max-width:400px">${esc(q.avoid)}</div>` : ""}
        ${done && S.qzPick !== q.answer ? `<button class="rt-srcb is-on" data-qz-next="1" style="height:36px;padding:0 18px">Tiếp</button>` : ""}
      </div>
    `;
  }

  function renderNatoPane() {
    const map = Object.fromEntries(DATA.nato.items.map((x) => [x.letter, x]));
    const chars = S.speller.toUpperCase().replace(/[^A-Z0-9]/g, "").split("");
    return `
      <div class="rt-nato">
        <div class="nato-bar">
          <input class="field" id="speller-input" placeholder="Gõ họ khách hoặc mã phòng (vd: SCHMIDT)" value="${esc(S.speller)}">
          ${chars.length ? `<button class="ng-tab is-on" data-spell-play="1" style="height:38px;flex:none">Đọc từng chữ</button>` : ""}
        </div>
        ${chars.length ? `
          <div class="speller-row">
            ${chars.map((ch) => {
              const it = map[ch];
              return it
                ? `<button class="speller-chip" data-play="${esc(it.audio)}" data-say="${esc(it.sample)}"><b>${ch}</b> ${esc(it.word)}</button>`
                : `<span class="speller-chip"><b>${ch}</b></span>`;
            }).join("")}
          </div>
        ` : ""}
        <div class="nato-grid">
          ${DATA.nato.items.map((it) => `
            <button class="nato-tile" data-play="${esc(it.audio)}" data-say="${esc(it.sample)}">
              <span class="nato-letter">${esc(it.letter)}</span>
              <span style="font-size:14px;font-weight:700">${esc(it.word)}</span>
            </button>
          `).join("")}
        </div>
      </div>
    `;
  }

  function renderVocabRight() {
    if (S.vocKind === "custom") {
      const cards = cardsForSet("custom", "custom");
      return `
        <div class="rt-card ${S.vocHideMean && S.vocWay === "flip" ? "is-masked" : ""}">
          <div class="rt-head">
            <div class="rt-title">
              <span class="rt-g">Từ ngoài quầy</span>
              <span class="rt-m">tự thêm khi gặp lúc đi làm</span>
            </div>
          </div>
          <form id="custom-word-form" class="form-grid">
            <input class="field" name="w" required placeholder="Từ tiếng Anh">
            <input class="field" name="vi" required placeholder="Nghĩa tiếng Việt">
            <input class="field" name="note" placeholder="Ghi chú">
            <button class="rt-srcb is-on" type="submit" style="height:38px;padding:0 16px">Lưu</button>
          </form>
          <div class="rt-words">${cards.length ? renderWordRows(cards) : `<div class="ak-msg"><div class="ak-msg-s">Thêm từ bạn gặp thực tế, thẻ sẽ tự hiện bên trái để ôn.</div></div>`}</div>
        </div>
      `;
    }

    if (S.vocKind === "mix") {
      const sets = learnedMixSets();
      return `
        <div class="rt-card">
          <div class="rt-head">
            <div class="rt-title">
              <span class="rt-g">Ôn tổng hợp</span>
              <span class="rt-m">${sets.length ? `${sets.length} bộ đã học` : "các bộ bạn tick đã học sẽ gom ở đây"}</span>
            </div>
          </div>
          <div class="rt-mix-list">
            ${sets.length ? sets.map((s) => {
              const clk = Store.deckClock(s.cards.map((c) => c.id));
              const lbl = clk.due ? `Còn ${clk.due}` : clk.k > 0 ? (clk.k === 1 ? "Mai" : `${clk.k} ngày nữa`) : "";
              const open = !!S.openMixSets[s.key];
              return `
                <div class="rt-mix-item ${open ? "is-open" : ""}">
                  <div class="rt-mix-row" data-mix-toggle="${esc(s.key)}">
                    <span class="rt-kind-tag k-${s.kind === "colloc" ? "col" : s.kind}">${esc(s.kindShort)}</span>
                    <span class="rt-mix-name">${esc(s.name)}</span>
                    <span class="rt-mix-due ${clk.due ? "" : clk.soon ? "is-soon" : "is-later"}">
                      ${lbl ? clockHtml(clk, true) : ""}${esc(lbl)}
                    </span>
                    <button class="rt-mix-open" data-mix-open-kind="${s.kind}" data-mix-open-u="${esc(s.unitId)}">Mở</button>
                  </div>
                  ${open ? `<div style="padding-left:6px">${renderWordRows(s.cards)}</div>` : ""}
                </div>
              `;
            }).join("") : `
              <div class="ak-msg">
                <div class="ak-msg-s">Khi học xong một chủ đề, bấm vòng tròn góc trên phải để chốt vào Ôn tổng hợp.</div>
              </div>
            `}
          </div>
        </div>
      `;
    }

    const u = getUnit(S.vocSel);
    const stepKey = S.vocKind === "word" ? "vocab" : "colloc";
    const isDone = !!Store.getUnitSteps(u.id)[stepKey];
    const cards = cardsForSet(S.vocKind, u.id);
    const hasQuiz = S.vocKind === "colloc";
    const hasNato = S.vocKind === "word" && u.id === "u03";
    const hasBar = hasQuiz || hasNato;
    const activePane = hasQuiz ? (S.vocPane === "quiz" ? "quiz" : "list")
      : hasNato ? (S.vocPane === "nato" ? "nato" : "list")
      : "list";
    const maskOn = S.vocHideMean && S.vocWay === "flip" && activePane === "list";
    const maskBtnHtml = (S.vocWay === "flip" && activePane === "list")
      ? `<button class="rt-srcb rt-mask ${S.vocHideMean ? "is-on" : ""}" data-toggle-mask="1">${S.vocHideMean ? "Hiện nghĩa" : "Ẩn nghĩa"}</button>`
      : "";

    let paneBody = `<div class="rt-words">${renderWordRows(cards)}</div>`;
    if (activePane === "quiz") paneBody = renderCollocQuizPane();
    else if (activePane === "nato") paneBody = renderNatoPane();

    return `
      <div class="rt-card ${maskOn ? "is-masked" : ""}">
        <div class="rt-head">
          <div class="rt-title">
            <span class="rt-g">${esc(u.title)}</span>
            <span class="rt-m">${esc(u.subtitle)}</span>
          </div>
          <div class="rt-btns">
            ${!hasBar ? maskBtnHtml : ""}
            ${ringHtml(isDone, `data-toggle-set-done="${esc(u.id)}" title="${isDone ? "Đã học, bấm để bỏ" : "Bấm khi đã học xong"}"`, true)}
          </div>
        </div>

        ${hasBar ? `
          <div class="rt-srcbar">
            <button class="rt-srcb ${activePane === "list" ? "is-on" : ""}" data-voc-pane="list">Danh sách</button>
            ${hasQuiz ? `<button class="rt-srcb ${activePane === "quiz" ? "is-on" : ""}" data-voc-pane="quiz">Điền từ</button>` : ""}
            ${hasNato ? `<button class="rt-srcb ${activePane === "nato" ? "is-on" : ""}" data-voc-pane="nato">Bảng NATO</button>` : ""}
            ${maskBtnHtml}
          </div>
        ` : ""}

        ${paneBody}
      </div>
    `;
  }

  function renderVocabPage() {
    const due = totalDueCount();
    const kinds = [
      ["mix", due > 0 ? `Ôn tổng hợp (${due})` : "Ôn tổng hợp"],
      ["word", "Từ cốt lõi"],
      ["colloc", "Collocation"],
      ["custom", "Tự thêm"]
    ];

    let stripHtml = "";
    if (S.vocKind === "word" || S.vocKind === "colloc") {
      const stepKey = S.vocKind === "word" ? "vocab" : "colloc";
      stripHtml = `
        <div class="rt-tabs">
          ${DATA.units.map((u) => {
            const done = !!Store.getUnitSteps(u.id)[stepKey];
            const cards = cardsForSet(S.vocKind, u.id);
            const clk = done ? Store.deckClock(cards.map((c) => c.id)) : null;
            return `
              <div class="rt-tab ${S.vocSel === u.id ? "is-sel" : ""}" data-voc-sel="${esc(u.id)}" role="button" tabindex="0">
                <img class="rt-tab-thumb" src="${esc(u.thumb)}" alt="">
                <div class="rt-tab-g">${esc(TAB_NAME[u.id])}</div>
                ${done ? clockHtml(clk, false) : ringHtml(false, `data-toggle-set-done="${esc(u.id)}" title="Đánh dấu đã học"`)}
              </div>
            `;
          }).join("")}
        </div>
      `;
    }

    return `
      <div class="rt ${S.vocWay === "type" ? "is-typing-mode" : ""}">
        <div class="rt-kinds">
          ${kinds.map(([id, label]) => `<button class="${S.vocKind === id ? "is-on" : ""}" data-voc-kind="${id}">${esc(label)}</button>`).join("")}
        </div>
        ${stripHtml}
        <div class="rt-grid">
          ${renderVocabLeft()}
          ${renderVocabRight()}
        </div>
        ${S.vocKind === "mix" ? renderPlan() : ""}
      </div>
    `;
  }

  /* ==================== TAB 2: LUYỆN NGHE (4 BÀI / ĐỢT + ẢNH + AVATAR) ==================== */

  function renderListenPage() {
    const list = allDialogues();
    const cur = list.find((d) => d.id === S.listenId) || list[0];
    const st = Store.get();
    const speed = st.speed || 1;
    const ds = S.dState;
    const done = !!st.dialogDone[cur.id];
    const meanings = wordLookupMap();
    const pickedMap = S.listenQuizPicked[cur.id] || {};
    const rounds = DATA.rounds || [];
    const curRound = rounds.find((r) => r.id === S.listenRound) || rounds[0];
    const roundItems = curRound
      ? curRound.ids.map((id) => list.find((d) => d.id === id)).filter(Boolean)
      : list.slice(0, 4);
    const avas = DATA.avatars || { R: "img/ava-receptionist.webp", G: "img/ava-guest.webp" };

    return `
      <div class="ng-play">
        <div class="ng-l">
          <div class="ng-cv" data-d-toggle="1" title="Bấm để phát hoặc tạm dừng">
            <img src="${esc(cur.img)}" alt="">
            <span class="ng-lv">${esc(cur.levelBadge)}</span>
          </div>

          <div class="ng-lb">
            <div class="ng-head">
              <div>
                <div class="ng-eye">
                  <span class="ng-sec-lbl ${done ? "is-ok" : ""}">${done ? "Đã nghe" : "Đang nghe"}</span>
                  ${rounds.length > 1 ? `<span class="ng-chip">Đợt ${cur.round}</span>` : ""}
                  <span class="ng-chip">${esc(cur.unitName)}</span>
                </div>
                <div class="ng-spot-t">${esc(cur.title)}</div>
                <div class="ng-spot-sub">${esc(cur.context)}</div>
              </div>
              ${ringHtml(done, `data-toggle-d-done="${esc(cur.id)}" title="${done ? "Đã nghe" : "Đánh dấu đã nghe"}"`, true)}
            </div>

            <div class="ng-bar" id="ng-bar" role="slider" aria-label="Tiến độ">
              <i id="ng-fill" style="width:${ds.duration > 0 ? Math.min(100, (ds.time / ds.duration) * 100) : 0}%"></i>
            </div>
            <div class="ng-tm">
              <span id="ng-now">${mm(ds.time)}</span>
              <span id="ng-dur">${mm(ds.duration || cur.duration)}</span>
            </div>

            <div class="ng-ctl">
              <button class="ng-ic ${ds.loopIndex >= 0 ? "is-on" : ""}" id="ng-loop-btn" data-d-loop="1" title="Lặp câu này" aria-label="Lặp câu này">${IC.loop}</button>
              <button class="ng-ic" data-d-jump="-1" title="Câu trước" aria-label="Câu trước">${IC.prev}</button>
              <button class="ng-ic is-main" id="ng-play-btn" data-d-toggle="1" aria-label="${ds.paused ? "Phát" : "Tạm dừng"}">${ds.paused ? IC.play : IC.pause}</button>
              <button class="ng-ic" data-d-jump="1" title="Câu sau" aria-label="Câu sau">${IC.next}</button>
              <button class="ng-ic" data-d-speed="1" title="Tốc độ">${String(speed).replace(".", ",")}x</button>
            </div>

            <div class="ng-w-sec">
              <span>Từ trong bài (bấm để nghe từng cách dùng)</span>
              <span>${cur.focus_terms.length} từ</span>
            </div>
            <div class="ng-words">
              ${cur.focus_terms.map((term) => {
                const m = meanings.get(term.toLowerCase()) || "";
                const hits = termHitIndices(cur.lines, term);
                const cntText = hits.length > 1 ? `${hits.length} câu` : hits.length === 1 ? "1 câu" : "";
                return `
                  <button class="ng-w" data-d-term="${esc(term)}" title="Bấm nhảy lần lượt qua các câu dùng cụm này">
                    <div class="ng-w-top">
                      <b>${esc(term)}</b>
                      ${cntText ? `<span class="ng-w-cnt">${cntText}</span>` : ""}
                    </div>
                    ${m ? `<span class="ng-w-vi">${esc(m)}</span>` : ""}
                  </button>
                `;
              }).join("")}
            </div>
          </div>
        </div>

        <div class="ng-r">
          <div class="ng-rh">
            <div class="ng-tabs">
              <button class="ng-tab ${S.listenPane === "lines" ? "is-on" : ""}" data-d-pane="lines">Lời thoại</button>
              <button class="ng-tab ${S.listenPane === "quiz" ? "is-on" : ""}" data-d-pane="quiz">Nghe hiểu (${cur.quiz.length})</button>
            </div>
            ${S.listenPane === "lines" ? `
              <div style="display:flex;gap:6px">
                <button class="ng-btn ${S.listenHide ? "is-on" : ""}" data-d-hide="1">${S.listenHide ? "Hiện lời" : "Ẩn lời"}</button>
                <button class="ng-btn ${S.listenVi ? "is-on" : ""}" data-d-vi="1">Dịch</button>
              </div>
            ` : ""}
          </div>

          <div class="ng-box-wrap">
            ${S.listenPane === "lines" ? `
              <div class="ng-box ${S.listenHide ? "is-hide" : ""}" id="ng-box">
                ${cur.lines.map((ln, idx) => {
                  const isR = ln.sp === "R";
                  const peek = !!S.listenPeek[`${cur.id}-${idx}`];
                  return `
                    <div class="ng-ln is-${ln.sp} ${ds.index === idx ? "is-on" : ""} ${peek ? "is-peek" : ""}" data-line-idx="${idx}">
                      <img class="ng-ava-img" src="${esc(isR ? avas.R : avas.G)}" alt="">
                      <div class="ng-bb">
                        <div class="ng-tx">${highlightDialogue(ln.en, cur.focus_terms)}</div>
                        ${S.listenVi && (!S.listenHide || peek) ? `<div class="ng-vi">${esc(ln.vi)}</div>` : ""}
                      </div>
                    </div>
                  `;
                }).join("")}
              </div>
            ` : `
              <div class="ng-box">
                <div class="ng-quiz">
                  ${cur.quiz.map((q, qi) => {
                    const picked = pickedMap[qi];
                    return `
                      <div class="ng-qcard">
                        <div class="ng-qq">${qi + 1}. ${esc(q.q)}</div>
                        ${q.options.map((opt, oi) => {
                          const cls = picked !== undefined ? (oi === q.ans ? "is-ok" : oi === picked ? "is-err" : "") : "";
                          return `<button class="ng-qopt ${cls}" data-d-quiz="${qi}" data-d-opt="${oi}" ${picked !== undefined ? "disabled" : ""}>${esc(opt)}</button>`;
                        }).join("")}
                        ${picked !== undefined ? `
                          <div class="ng-qex">
                            <span>${esc(q.explain)}</span>
                            <button class="ng-btn" data-d-evidence="${q.line_idx}">Nghe câu bằng chứng</button>
                          </div>
                        ` : ""}
                      </div>
                    `;
                  }).join("")}
                </div>
              </div>
            `}
          </div>
        </div>
      </div>

      <div class="ld-bar">
        ${rounds.length > 1 ? `
          <div class="ld-pills">
            ${rounds.map((r) => {
              const doneCount = r.ids.filter((id) => !!st.dialogDone[id]).length;
              const allDone = doneCount === r.ids.length;
              return `
                <button class="ld-pill ${S.listenRound === r.id ? "is-on" : ""} ${allDone ? "is-all-done" : ""}" data-d-round="${r.id}">
                  <span>${esc(r.name)}</span>
                  <span class="ld-pill-n">${doneCount}/${r.ids.length}</span>
                </button>
              `;
            }).join("")}
          </div>
          ${curRound ? `<div class="ld-round-note">${esc(curRound.title)} (${esc(curRound.level)}) - Nghe lặp kỹ 4 bài này rồi mới sang đợt sau</div>` : ""}
        ` : `
          <div style="font-size:14.5px;font-weight:700;color:var(--text)">${roundItems.length} bài nghe cơ bản (${roundItems.filter((d) => !!st.dialogDone[d.id]).length}/${roundItems.length})</div>
          <div class="ld-round-note">Nghe đi nghe lại 4 bài này cho quen tai và thuộc cách dùng câu</div>
        `}
      </div>

      <div class="ld-cards">
        ${roundItems.map((d) => {
          const isCur = d.id === cur.id;
          const isD = !!st.dialogDone[d.id];
          const badgeHtml = isCur
            ? `<span class="yp-st is-now">${isD ? "Đã nghe" : "Đang nghe"}</span>`
            : isD
              ? `<span class="yp-st is-done">Đã nghe</span>`
              : `<span class="yp-st">${esc(d.unitName)}</span>`;
          return `
            <button class="ng-card ${isCur ? "is-cur" : ""} ${isD ? "is-done" : ""}" data-pick-dialogue="${esc(d.id)}">
              <div class="yp-thumb">
                <img src="${esc(d.img)}" alt="">
                ${badgeHtml}
                <span class="ng-lv">${esc(d.levelBadge)}</span>
                <span class="yp-dur">${mm(d.duration)}</span>
              </div>
              <div class="ld-card-b">
                <div class="ng-ctitle">${esc(d.title)}</div>
                <div class="ng-cwords">${esc(d.focus_terms.slice(0, 4).join(", "))}</div>
              </div>
            </button>
          `;
        }).join("")}
      </div>
    `;
  }

  /* ==================== TAB 3: LUYỆN NÓI ==================== */

  function speakKeywords(unit, modelEn) {
    const terms = [
      ...unit.collocations.map((c) => c.phrase),
      ...unit.vocab.map((v) => v.w)
    ];
    const hits = [];
    const seen = new Set();
    for (const t of terms) {
      const re = buildTermRegex([t]);
      if (re && re.test(modelEn)) {
        const key = t.toLowerCase();
        if (!seen.has(key)) { seen.add(key); hits.push(t); }
      }
      if (hits.length >= 3) break;
    }
    if (hits.length) return hits;
    const stop = new Set(["sorry", "please", "would", "could", "should", "there", "their", "about", "while", "right", "thank", "hello", "morning", "madam"]);
    const words = (modelEn.match(/[A-Za-z][A-Za-z'-]{3,}/g) || []).filter((w) => !stop.has(w.toLowerCase()));
    return [...new Set(words)].slice(0, 3);
  }

  function renderSpeakPage() {
    const u = getUnit(S.speakUnit);
    const items = u.roleplays;
    const idx = Math.max(0, Math.min(items.length - 1, S.speakIdx));
    const cur = items[idx];
    const isSelf = S.speakMode === "self";
    const choices = shuffle(cur.choices, cur.id);
    const st = Store.get();
    const unitDone = !!Store.getUnitSteps(u.id).roleplay;
    const avas = DATA.avatars || { R: "img/ava-receptionist.webp", G: "img/ava-guest.webp" };
    const hints = speakKeywords(u, cur.model_en);

    return `
      <div class="rt-tabs">
        ${DATA.units.map((unit) => {
          const done = !!Store.getUnitSteps(unit.id).roleplay;
          return `
            <div class="rt-tab ${S.speakUnit === unit.id ? "is-sel" : ""}" data-sp-unit="${esc(unit.id)}" role="button" tabindex="0">
              <img class="rt-tab-thumb" src="${esc(unit.thumb)}" alt="">
              <div class="rt-tab-g">${esc(TAB_NAME[unit.id])}</div>
              ${ringHtml(done, `data-sp-unit-done="${esc(unit.id)}" title="${done ? "Đã luyện xong" : "Đánh dấu xong"}"`)}
            </div>
          `;
        }).join("")}
      </div>

      <div class="rt-grid">
        <div class="ak">
          <div class="ak-head">
            <div class="ak-ttl">
              <div class="ak-seg">
                <button class="${isSelf ? "is-on" : ""}" data-sp-mode="self">Tự nói</button>
                <button class="${!isSelf ? "is-on" : ""}" data-sp-mode="choice">Chọn câu</button>
              </div>
            </div>
            <button class="ak-all ${S.speakHideGuest ? "is-on" : ""}" data-sp-hide="1">${S.speakHideGuest ? "Hiện lời khách" : "Ẩn lời khách"}</button>
            <div class="ak-cnt">${idx + 1}/${items.length}</div>
          </div>

          <div class="sp-stage">
            <div class="sp-ctx">${esc(cur.situation)}</div>

            <div class="sp-turn">
              <img class="sp-ava" src="${esc(avas.G)}" alt="">
              <div class="sp-bubble">
                <div class="sp-bhead">
                  <span class="sp-who">Khách nói</span>
                  <button class="ak-spk ${playingUrl === cur.guest_audio ? "is-playing" : ""}" data-play="${esc(cur.guest_audio)}" data-say="${esc(cur.guest_en)}" aria-label="Nghe khách nói">${IC.spk}</button>
                </div>
                <div class="sp-quote ${S.speakHideGuest ? "is-blur" : ""}">${esc(cur.guest_en)}</div>
                ${S.speakHideGuest ? "" : `<div class="sp-vi">${esc(cur.guest_vi)}</div>`}
              </div>
            </div>

            ${isSelf ? `
              <div class="sp-turn">
                <img class="sp-ava" src="${esc(avas.R)}" alt="">
                ${S.speakRevealed ? `
                  <div class="sp-bubble sp-reply-ok">
                    <div class="sp-bhead">
                      <span class="sp-who is-ok">Câu chuẩn lễ tân</span>
                      <button class="ak-spk ${playingUrl === cur.model_audio ? "is-playing" : ""}" data-play="${esc(cur.model_audio)}" data-say="${esc(cur.model_en)}" aria-label="Nghe câu chuẩn">${IC.spk}</button>
                    </div>
                    <div class="sp-quote">${esc(cur.model_en)}</div>
                    <div class="sp-vi">${esc(cur.model_vi)}</div>
                  </div>
                ` : `
                  <div class="sp-bubble sp-prompt">
                    <div class="sp-prompt-t">Tới lượt bạn đáp lại khách</div>
                    <div class="sp-prompt-s">Thử nói thành tiếng câu trả lời của bạn trước khi mở đáp án.</div>
                    ${S.speakHint && hints.length ? `
                      <div class="sp-hints">
                        ${hints.map((h) => `<span class="sp-hchip">${esc(h)}</span>`).join("")}
                      </div>
                    ` : (hints.length ? `<button class="sp-hint-btn" data-sp-hint="1">Gợi ý từ khóa</button>` : "")}
                  </div>
                `}
              </div>

              ${S.speakRevealed ? `
                <div class="sp-avoid">
                  <b>Tránh nói:</b> "${esc(cur.avoid_en)}" (${esc(cur.avoid_why)})
                </div>
              ` : ""}
            ` : `
              <div class="sp-choices">
                ${choices.map((ch, ci) => {
                  const cls = S.speakPicked !== null ? (ch.ok ? "is-ok" : ci === S.speakPicked ? "is-no" : "") : "";
                  return `
                    <button class="sp-opt ${cls}" data-sp-pick="${ci}" ${S.speakPicked !== null ? "disabled" : ""}>
                      ${esc(ch.en)}
                      ${S.speakPicked !== null ? `<span class="sp-why">${esc(ch.why)}</span>` : ""}
                    </button>
                  `;
                }).join("")}
              </div>
            `}
          </div>

          <div class="ak-foot">
            ${isSelf ? (S.speakRevealed ? `
              <div class="ak-rate">
                <button class="ak-e e1" data-sp-grade="0"><span class="ak-el">Còn khựng</span></button>
                <button class="ak-e e3" data-sp-grade="1"><span class="ak-el">Nói được</span></button>
              </div>
            ` : `<button class="ak-show" data-sp-reveal="1">Xem và nghe câu mẫu</button>`) : (S.speakPicked !== null ? `
              <button class="ak-show" data-sp-next="1">Tình huống tiếp</button>
            ` : "")}
          </div>
        </div>

        <div class="rt-card">
          <div class="rt-head">
            <div class="rt-title">
              <span class="rt-g">${esc(u.title)}</span>
              <span class="rt-m">4 tình huống tại quầy</span>
            </div>
            ${ringHtml(unitDone, `data-sp-unit-done="${esc(u.id)}"`, true)}
          </div>
          <div class="rt-words sp-list">
            ${items.map((r, ri) => {
              const rDone = !!st.roleDone[r.id];
              return `
                <div class="sp-item ${ri === idx ? "is-active" : ""}" data-sp-idx="${ri}">
                  ${ringHtml(rDone, `data-sp-row-done="${esc(r.id)}"`)}
                  <div class="sp-item-body">
                    <div class="sp-item-meta">
                      <span>Tình huống ${ri + 1}</span>
                      ${rDone ? `<span class="sp-done-tag">Đã luyện</span>` : ""}
                    </div>
                    <div class="sp-item-sit">${esc(r.situation)}</div>
                  </div>
                  ${rDone ? `<button class="rt-spk" data-play="${esc(r.model_audio)}" data-say="${esc(r.model_en)}" aria-label="Nghe câu chuẩn">${IC.spk}</button>` : ""}
                </div>
              `;
            }).join("")}
          </div>
        </div>
      </div>
    `;
  }

  /* ==================== PERSISTENT SHELL & GLIDING NAV ==================== */

  function mountShell() {
    const dark = Store.get().theme === "dark";
    const tabs = [
      ["vocab", "Từ vựng", IC.book],
      ["listen", "Luyện nghe", IC.ear],
      ["speak", "Luyện nói", IC.mic]
    ];

    document.getElementById("app").innerHTML = `
      <header class="topbar">
        <div class="topbar-inner">
          <div class="brand">
            <div class="brand-mark">${IC.brand}</div>
            <div class="brand-title">Lobi</div>
          </div>

          <nav class="ng-nav" id="desk-nav" aria-label="Mục chính">
            <span class="ng-nav-slider" id="nav-slider" aria-hidden="true"></span>
            ${tabs.map(([id, lbl, ic]) => `
              <button class="ng-ntab" data-tab="${id}">
                ${ic}<span>${lbl}</span>
                ${id === "vocab" ? `<span class="nav-due" id="desk-due" style="display:none"></span>` : ""}
              </button>
            `).join("")}
          </nav>

          <div class="top-actions">
            <button class="ic-btn" data-toggle-theme="1" aria-label="Đổi nền sáng tối">${dark ? IC.sun : IC.moon}</button>
            <button class="ic-btn" data-open-settings="1" aria-label="Sao lưu và cài app">${IC.gear}</button>
          </div>
        </div>
      </header>

      <main class="main"><div id="view-root" class="view-root"></div></main>

      <nav class="bottom-nav" aria-label="Điều hướng điện thoại">
        ${tabs.map(([id, lbl, ic]) => `
          <button class="bnav-btn" data-tab="${id}">
            ${ic}<span>${lbl}</span>
            ${id === "vocab" ? `<span class="bnav-dot" id="mob-due" style="display:none"></span>` : ""}
          </button>
        `).join("")}
      </nav>
    `;
    shellMounted = true;
  }

  function updateNavSlider() {
    const nav = document.getElementById("desk-nav");
    const slider = document.getElementById("nav-slider");
    const active = nav?.querySelector(`.ng-ntab[data-tab="${route.tab}"]`);
    if (!slider || !active || active.offsetWidth === 0) return;
    slider.style.width = `${active.offsetWidth}px`;
    slider.style.transform = `translateX(${active.offsetLeft}px)`;
    slider.classList.add("is-ready");
  }

  function syncShellChrome() {
    const due = totalDueCount();
    const dueTxt = due > 99 ? "99+" : String(due);
    const deskDue = document.getElementById("desk-due");
    const mobDue = document.getElementById("mob-due");
    if (deskDue) {
      deskDue.textContent = dueTxt;
      deskDue.style.display = due > 0 ? "" : "none";
    }
    if (mobDue) {
      mobDue.textContent = dueTxt;
      mobDue.style.display = due > 0 ? "" : "none";
    }
    document.querySelectorAll("[data-tab]").forEach((btn) => {
      btn.classList.toggle("is-on", btn.dataset.tab === route.tab);
    });
    requestAnimationFrame(updateNavSlider);
  }

  function render(animate = false) {
    if (!DATA) return;
    if (!shellMounted) mountShell();

    let body = "";
    if (route.tab === "vocab") body = renderVocabPage();
    else if (route.tab === "listen") body = renderListenPage();
    else body = renderSpeakPage();

    const prevTr = document.getElementById("ng-box")?.scrollTop ?? 0;
    const prevList = document.querySelector(".rt-words, .rt-mix-list")?.scrollTop ?? 0;

    const root = document.getElementById("view-root");
    if (animate) {
      root.classList.remove("is-entering");
      void root.offsetWidth;
      root.classList.add("is-entering");
    } else {
      root.classList.remove("is-entering");
    }
    root.innerHTML = body;
    syncShellChrome();

    const tr = document.getElementById("ng-box");
    if (tr && prevTr && !animate) tr.scrollTop = prevTr;
    const rl = document.querySelector(".rt-words, .rt-mix-list");
    if (rl && prevList && !animate) rl.scrollTop = prevList;

    if (route.tab === "vocab" && S.vocWay === "type" && !S.vocTypeRes && S.vocQueue.length) {
      document.getElementById("v-type-input")?.focus();
    }
  }

  function openSettings() {
    const code = Store.exportCode();
    const root = document.getElementById("modal-root");
    root.innerHTML = `
      <div class="modal-backdrop">
        <div class="modal-sheet">
          <div style="display:flex;justify-content:space-between;align-items:center">
            <div style="font-size:16px;font-weight:700">Sao lưu và cài app</div>
            <button class="ng-btn" data-close-modal="1">Đóng</button>
          </div>
          <div style="background:var(--dv-card);padding:12px 14px;border-radius:12px;font-size:13px;color:var(--muted)">
            <strong style="color:var(--text)">Cài ra màn hình chính điện thoại:</strong><br>
            iPhone Safari: Chia sẻ -> Thêm vào MH chính.<br>
            Android Chrome: Menu 3 chấm -> Thêm vào màn hình chính.
          </div>
          <div>
            <div style="font-size:13.5px;font-weight:700;margin-bottom:6px">Chuyển tiến độ giữa điện thoại và máy tính</div>
            <textarea class="code-area" id="backup-code-box" spellcheck="false">${esc(code)}</textarea>
            <div style="display:flex;gap:8px;margin-top:8px;flex-wrap:wrap">
              <button class="ng-tab is-on" id="btn-copy-code">Chép mã</button>
              <button class="ng-btn" id="btn-import-code" style="height:34px">Khôi phục từ mã</button>
            </div>
          </div>
          <div style="display:flex;justify-content:space-between;align-items:center;border-top:1px solid var(--dv-line);padding-top:12px">
            <span style="font-size:13px;color:var(--muted)">Xóa toàn bộ tiến độ máy này</span>
            <button class="ng-btn" id="btn-reset-all" style="color:var(--dv-video)">Đặt lại</button>
          </div>
        </div>
      </div>
    `;
    document.getElementById("btn-copy-code").onclick = async () => {
      try { await navigator.clipboard.writeText(Store.exportCode()); toast("Đã chép mã sao lưu"); }
      catch { const b = document.getElementById("backup-code-box"); b.select(); document.execCommand("copy"); toast("Đã chọn mã"); }
    };
    document.getElementById("btn-import-code").onclick = () => {
      try { Store.importCode(document.getElementById("backup-code-box").value); applyTheme(); root.innerHTML = ""; buildVocabQueue(); toast("Đã khôi phục"); render(true); }
      catch (err) { toast(err.message || "Mã không hợp lệ"); }
    };
    document.getElementById("btn-reset-all").onclick = () => {
      if (!window.confirm("Xóa toàn bộ tiến độ trên máy này?")) return;
      Store.resetAll(); root.innerHTML = ""; buildVocabQueue(); toast("Đã đặt lại"); render(true);
    };
  }

  function switchTab(tab, opts = {}) {
    if (!["vocab", "listen", "speak"].includes(tab)) tab = "vocab";
    const changed = route.tab !== tab || !!opts.force;
    if (tab !== "listen") stopDialogue();
    AudioCtl.stopClip();
    route.tab = tab;
    if (tab === "vocab") {
      buildVocabQueue();
      if (S.vocKind === "colloc" && S.vocPane === "quiz") buildQuizQueue();
    } else if (tab === "listen") {
      loadDialogueById(opts.dialogueId || S.listenId, !!opts.autoplay);
    } else if (tab === "speak") {
      S.speakRevealed = false;
      S.speakPicked = null;
    }
    const h = `#${tab}`;
    if (window.location.hash !== h) history.replaceState(null, "", h);
    render(changed);
    window.scrollTo({ top: 0, behavior: "instant" });
  }

  /* ==================== EVENTS ==================== */

  document.addEventListener("click", (e) => {
    if (e.target.classList.contains("modal-backdrop") || e.target.closest("[data-close-modal]")) {
      document.getElementById("modal-root").innerHTML = "";
      return;
    }

    const delCustom = e.target.closest("[data-del-custom]");
    if (delCustom) {
      e.stopPropagation();
      Store.deleteCustomWord(delCustom.dataset.delCustom);
      buildVocabQueue();
      toast("Đã xóa");
      render();
      return;
    }

    const playEl = e.target.closest("[data-play]");
    if (playEl) {
      e.stopPropagation();
      AudioCtl.playClip(playEl.dataset.play, playEl.dataset.say || "");
      return;
    }

    const tabEl = e.target.closest("[data-tab]");
    if (tabEl) { switchTab(tabEl.dataset.tab); return; }

    const jumpListen = e.target.closest("[data-jump-listen]");
    if (jumpListen) {
      S.listenPane = "lines";
      switchTab("listen", { dialogueId: jumpListen.dataset.jumpListen, autoplay: false, force: true });
      return;
    }

    if (e.target.closest("[data-toggle-theme]")) {
      Store.setTheme(Store.get().theme === "dark" ? "light" : "dark");
      applyTheme();
      return;
    }
    if (e.target.closest("[data-open-settings]")) { openSettings(); return; }

    /* Từ vựng */
    const kindEl = e.target.closest("[data-voc-kind]");
    if (kindEl) {
      S.vocKind = kindEl.dataset.vocKind;
      S.vocAllMode = false;
      S.vocPane = "list";
      buildVocabQueue();
      render(true);
      return;
    }

    const setDoneEl = e.target.closest("[data-toggle-set-done]");
    if (setDoneEl) {
      e.stopPropagation();
      const uid = setDoneEl.dataset.toggleSetDone;
      const stepKey = S.vocKind === "colloc" ? "colloc" : "vocab";
      const cur = !!Store.getUnitSteps(uid)[stepKey];
      Store.setUnitStep(uid, stepKey, !cur);
      render();
      return;
    }

    const selEl = e.target.closest("[data-voc-sel]");
    if (selEl) {
      S.vocSel = selEl.dataset.vocSel;
      S.vocAllMode = false;
      if (S.vocPane === "nato" && S.vocSel !== "u03") S.vocPane = "list";
      Store.setActiveUnit(S.vocSel);
      buildVocabQueue();
      if (S.vocKind === "colloc" && S.vocPane === "quiz") buildQuizQueue();
      render();
      return;
    }

    const wayEl = e.target.closest("[data-v-way]");
    if (wayEl) {
      S.vocWay = wayEl.dataset.vWay;
      S.vocFlipped = false;
      S.vocTyped = "";
      S.vocTypeRes = null;
      S.vocHint = false;
      render();
      return;
    }

    if (e.target.closest("[data-voc-all-toggle]")) {
      S.vocAllMode = !S.vocAllMode;
      buildVocabQueue();
      render();
      return;
    }

    if (e.target.closest("[data-voc-all]")) {
      if (S.vocKind === "mix" && !learnedMixSets().length) {
        S.vocKind = "word";
        S.vocAllMode = false;
      } else {
        S.vocAllMode = true;
      }
      buildVocabQueue();
      render();
      return;
    }

    const paneEl = e.target.closest("[data-voc-pane]");
    if (paneEl) {
      S.vocPane = paneEl.dataset.vocPane;
      if (S.vocPane === "quiz") buildQuizQueue();
      render();
      return;
    }

    if (e.target.closest("[data-toggle-mask]")) {
      S.vocHideMean = !S.vocHideMean;
      render();
      return;
    }

    const offEl = e.target.closest("[data-toggle-off]");
    if (offEl) {
      Store.toggleOff(offEl.dataset.toggleOff);
      buildVocabQueue();
      render();
      return;
    }

    const flipEl = e.target.closest("[data-v-flip]");
    if (flipEl && !S.vocFlipped && S.vocQueue.length) {
      S.vocFlipped = true;
      const cur = allStudyCards().find((c) => c.id === S.vocQueue[0]);
      if (cur) AudioCtl.playClip(cur.audio, cur.en);
      render();
      return;
    }

    const gradeEl = e.target.closest("[data-v-grade]");
    if (gradeEl) {
      const ok = gradeEl.dataset.vGrade === "1";
      const id = S.vocQueue.shift();
      if (id) {
        Store.gradeCard(id, ok);
        if (!ok) S.vocQueue.push(id);
      }
      S.vocFlipped = false;
      render();
      return;
    }

    if (e.target.closest("[data-v-hint]")) { S.vocHint = true; render(); return; }

    if (e.target.closest("[data-v-type-next]")) {
      const id = S.vocQueue.shift();
      if (id && S.vocTypeRes) {
        Store.gradeCard(id, S.vocTypeRes.ok);
        if (!S.vocTypeRes.ok) S.vocQueue.push(id);
      }
      S.vocTyped = "";
      S.vocTypeRes = null;
      S.vocHint = false;
      render();
      return;
    }

    const qzPick = e.target.closest("[data-qz-pick]");
    if (qzPick && S.qzQueue.length && S.qzPick === null) {
      const q = S.qzQueue[0];
      S.qzPick = qzPick.dataset.qzPick;
      AudioCtl.playClip(q.ex_audio, q.ex);
      render();
      if (S.qzPick === q.answer) {
        setTimeout(() => {
          if (S.qzQueue[0] === q && S.qzPick === q.answer) {
            S.qzQueue.shift();
            S.qzPick = null;
            render();
          }
        }, 900);
      }
      return;
    }

    if (e.target.closest("[data-qz-next]")) {
      const q = S.qzQueue.shift();
      if (q) S.qzQueue.push({ ...q, opts: shuffle(q.options, `${q.id}-${Date.now()}`) });
      S.qzPick = null;
      render();
      return;
    }

    if (e.target.closest("[data-qz-restart]")) { buildQuizQueue(); render(); return; }

    if (e.target.closest("[data-spell-play]")) {
      const map = Object.fromEntries(DATA.nato.items.map((x) => [x.letter, x]));
      const chars = S.speller.toUpperCase().replace(/[^A-Z0-9]/g, "").split("");
      AudioCtl.speakFallback(chars.map((ch) => (map[ch] ? `${ch} as in ${map[ch].word}` : ch)).join(", "));
      return;
    }

    const mixOpen = e.target.closest("[data-mix-open-kind]");
    if (mixOpen) {
      e.stopPropagation();
      S.vocKind = mixOpen.dataset.mixOpenKind;
      if (mixOpen.dataset.mixOpenU.startsWith("u")) S.vocSel = mixOpen.dataset.mixOpenU;
      S.vocAllMode = false;
      S.vocPane = "list";
      buildVocabQueue();
      render(true);
      return;
    }

    const mixT = e.target.closest("[data-mix-toggle]");
    if (mixT) {
      const k = mixT.dataset.mixToggle;
      S.openMixSets[k] = !S.openMixSets[k];
      render();
      return;
    }

    /* Luyện nghe */
    const dDone = e.target.closest("[data-toggle-d-done]");
    if (dDone) {
      const did = dDone.dataset.toggleDDone;
      const d = allDialogues().find((x) => x.id === did);
      if (d) Store.toggleDialogueDone(did, d.unitId, getUnit(d.unitId).dialogues);
      render();
      return;
    }

    if (e.target.closest("[data-d-toggle]") && dPlayer) { dPlayer.toggle(); return; }
    const dJump = e.target.closest("[data-d-jump]");
    if (dJump && dPlayer) { dPlayer.jumpLine(Number(dJump.dataset.dJump)); return; }
    if (e.target.closest("[data-d-loop]") && dPlayer) {
      const i = dPlayer.toggleLoop();
      toast(i >= 0 ? "Lặp câu đang nghe" : "Tắt lặp câu");
      return;
    }
    const dSp = e.target.closest("[data-d-speed]");
    if (dSp && dPlayer) {
      const sp = [0.75, 0.85, 1, 1.15];
      const next = sp[(sp.indexOf(Store.get().speed || 1) + 1) % sp.length];
      Store.setSpeed(next);
      dPlayer.setSpeed(next);
      dSp.textContent = `${String(next).replace(".", ",")}x`;
      return;
    }
    const bar = e.target.closest("#ng-bar");
    if (bar && dPlayer) {
      const r = bar.getBoundingClientRect();
      const ratio = Math.max(0, Math.min(1, (e.clientX - r.left) / r.width));
      const d = allDialogues().find((x) => x.id === S.listenId);
      dPlayer.seek(ratio * (S.dState.duration || d?.duration || 1), !S.dState.paused);
      return;
    }
    const dPane = e.target.closest("[data-d-pane]");
    if (dPane) { S.listenPane = dPane.dataset.dPane; render(); return; }
    if (e.target.closest("[data-d-hide]")) { S.listenHide = !S.listenHide; S.listenPeek = {}; render(); return; }
    if (e.target.closest("[data-d-vi]")) { S.listenVi = !S.listenVi; render(); return; }

    const lnEl = e.target.closest(".ng-ln[data-line-idx]");
    if (lnEl && dPlayer) {
      const idx = Number(lnEl.dataset.lineIdx);
      if (S.listenHide) { S.listenPeek[`${S.listenId}-${idx}`] = true; lnEl.classList.add("is-peek"); }
      dPlayer.playLine(idx);
      return;
    }

    /* Cycle through EVERY sentence using this term (exact nghe.js behavior) */
    const dTerm = e.target.closest("[data-d-term]");
    if (dTerm && dPlayer) {
      const term = dTerm.dataset.dTerm;
      const d = allDialogues().find((x) => x.id === S.listenId);
      const hits = termHitIndices(d.lines, term);
      if (!hits.length) return;
      const prevPos = S.listenLastHit[term] ?? -1;
      const nextPos = (prevPos + 1) % hits.length;
      S.listenLastHit[term] = nextPos;
      const lineIdx = hits[nextPos];
      if (S.listenPane !== "lines") { S.listenPane = "lines"; render(); }
      dPlayer.playLine(lineIdx);
      if (hits.length > 1) toast(`Câu ${nextPos + 1}/${hits.length} dùng "${term}"`);
      return;
    }

    const dQz = e.target.closest("[data-d-quiz]");
    if (dQz) {
      const d = allDialogues().find((x) => x.id === S.listenId);
      const qi = Number(dQz.dataset.dQuiz);
      const oi = Number(dQz.dataset.dOpt);
      if (!S.listenQuizPicked[d.id]) S.listenQuizPicked[d.id] = {};
      S.listenQuizPicked[d.id][qi] = oi;
      const pk = S.listenQuizPicked[d.id];
      if (d.quiz.every((_, i) => pk[i] !== undefined)) {
        const sc = d.quiz.reduce((a, q, i) => a + (pk[i] === q.ans ? 1 : 0), 0);
        Store.markDialogue(d.id, d.unitId, sc, d.quiz.length, getUnit(d.unitId).dialogues);
      }
      render();
      return;
    }
    const dEv = e.target.closest("[data-d-evidence]");
    if (dEv && dPlayer) {
      const li = Number(dEv.dataset.dEvidence);
      S.listenPane = "lines";
      S.listenPeek[`${S.listenId}-${li}`] = true;
      render();
      dPlayer.playLine(li);
      return;
    }
    const dRound = e.target.closest("[data-d-round]");
    if (dRound) {
      const rId = Number(dRound.dataset.dRound);
      if (rId !== S.listenRound) {
        S.listenRound = rId;
        const r = (DATA.rounds || []).find((x) => x.id === rId);
        if (r && r.ids.length && !r.ids.includes(S.listenId)) {
          S.listenPane = "lines";
          loadDialogueById(r.ids[0], false);
        }
        render(true);
      }
      return;
    }
    const pickD = e.target.closest("[data-pick-dialogue]");
    if (pickD) {
      const targetId = pickD.dataset.pickDialogue;
      if (targetId === S.listenId && dPlayer) {
        dPlayer.toggle();
      } else {
        S.listenPane = "lines";
        loadDialogueById(targetId, true);
        render();
      }
      window.scrollTo({ top: 0, behavior: "smooth" });
      return;
    }

    /* Luyện nói */
    const spUnitDone = e.target.closest("[data-sp-unit-done]");
    if (spUnitDone) {
      e.stopPropagation();
      const uid = spUnitDone.dataset.spUnitDone;
      const cur = !!Store.getUnitSteps(uid).roleplay;
      Store.setUnitStep(uid, "roleplay", !cur);
      render();
      return;
    }
    const spUnit = e.target.closest("[data-sp-unit]");
    if (spUnit) {
      S.speakUnit = spUnit.dataset.spUnit;
      S.speakIdx = 0; S.speakRevealed = false; S.speakPicked = null; S.speakHint = false;
      render();
      return;
    }
    const spMode = e.target.closest("[data-sp-mode]");
    if (spMode) { S.speakMode = spMode.dataset.spMode; S.speakRevealed = false; S.speakPicked = null; S.speakHint = false; render(); return; }
    if (e.target.closest("[data-sp-hide]")) { S.speakHideGuest = !S.speakHideGuest; render(); return; }
    if (e.target.closest("[data-sp-hint]")) { S.speakHint = true; render(); return; }
    if (e.target.closest("[data-sp-reveal]")) {
      S.speakRevealed = true;
      const cur = getUnit(S.speakUnit).roleplays[S.speakIdx];
      if (cur) AudioCtl.playClip(cur.model_audio, cur.model_en);
      render();
      return;
    }
    const spGrade = e.target.closest("[data-sp-grade]");
    if (spGrade) {
      const u = getUnit(S.speakUnit);
      const cur = u.roleplays[S.speakIdx];
      if (spGrade.dataset.spGrade === "1" && cur) Store.markRoleplay(cur.id, u.id, u.roleplays);
      S.speakIdx = (S.speakIdx + 1) % u.roleplays.length;
      S.speakRevealed = false;
      S.speakHint = false;
      render();
      return;
    }
    const spPick = e.target.closest("[data-sp-pick]");
    if (spPick) {
      const u = getUnit(S.speakUnit);
      const cur = u.roleplays[S.speakIdx];
      S.speakPicked = Number(spPick.dataset.spPick);
      Store.markRoleplay(cur.id, u.id, u.roleplays);
      AudioCtl.playClip(cur.model_audio, cur.model_en);
      render();
      return;
    }
    if (e.target.closest("[data-sp-next]")) {
      const u = getUnit(S.speakUnit);
      S.speakIdx = (S.speakIdx + 1) % u.roleplays.length;
      S.speakPicked = null;
      S.speakHint = false;
      render();
      return;
    }
    const spRowDone = e.target.closest("[data-sp-row-done]");
    if (spRowDone) {
      e.stopPropagation();
      const u = getUnit(S.speakUnit);
      Store.toggleRoleplayDone(spRowDone.dataset.spRowDone, u.id, u.roleplays);
      render();
      return;
    }
    const spIdxEl = e.target.closest("[data-sp-idx]");
    if (spIdxEl) {
      S.speakIdx = Number(spIdxEl.dataset.spIdx);
      S.speakRevealed = false; S.speakPicked = null; S.speakHint = false;
      render();
      return;
    }
  });

  document.addEventListener("input", (e) => {
    if (e.target.id === "v-type-input") { S.vocTyped = e.target.value; }
    else if (e.target.id === "speller-input") {
      S.speller = e.target.value;
      const pos = e.target.selectionStart;
      render();
      const el = document.getElementById("speller-input");
      if (el) { el.focus(); el.setSelectionRange(pos, pos); }
    }
  });

  document.addEventListener("submit", (e) => {
    if (e.target.id === "v-type-form") {
      e.preventDefault();
      const cur = allStudyCards().find((c) => c.id === S.vocQueue[0]);
      if (!cur) return;
      const norm = (s) => s.trim().toLowerCase().replace(/[-\u2013\u2014]/g, " ").replace(/\s+/g, " ");
      S.vocTypeRes = { ok: norm(S.vocTyped) === norm(cur.en) };
      AudioCtl.playClip(cur.audio, cur.en);
      render();
    } else if (e.target.id === "custom-word-form") {
      e.preventDefault();
      const fd = new FormData(e.target);
      const w = String(fd.get("w") || "").trim();
      const vi = String(fd.get("vi") || "").trim();
      const note = String(fd.get("note") || "").trim();
      if (!w || !vi) return;
      Store.addCustomWord(w, vi, note);
      buildVocabQueue();
      toast(`Đã lưu "${w}"`);
      render();
    }
  });

  document.addEventListener("keydown", (e) => {
    const tag = document.activeElement?.tagName;
    if (document.getElementById("modal-root").innerHTML) {
      if (e.key === "Escape") document.getElementById("modal-root").innerHTML = "";
      return;
    }
    if (tag === "INPUT" || tag === "TEXTAREA") {
      if (e.key === "Enter" && route.tab === "vocab" && S.vocWay === "type" && S.vocTypeRes) {
        e.preventDefault();
        document.querySelector("[data-v-type-next]")?.click();
      }
      return;
    }
    if (route.tab === "vocab" && S.vocWay === "flip" && S.vocQueue.length) {
      if (e.code === "Space") {
        e.preventDefault();
        if (!S.vocFlipped) document.querySelector("[data-v-flip]")?.click();
        else document.querySelector('[data-v-grade="1"]')?.click();
      } else if (e.key === "1" && S.vocFlipped) {
        document.querySelector('[data-v-grade="0"]')?.click();
      } else if (e.key === "2" && S.vocFlipped) {
        document.querySelector('[data-v-grade="1"]')?.click();
      } else if (e.key.toLowerCase() === "p" || e.key.toLowerCase() === "r") {
        document.querySelector(".ak-head .ak-spk")?.click();
      }
    } else if (route.tab === "vocab" && S.vocWay === "type" && S.vocTypeRes && e.key === "Enter") {
      e.preventDefault();
      document.querySelector("[data-v-type-next]")?.click();
    } else if (route.tab === "listen" && dPlayer && e.code === "Space") {
      e.preventDefault();
      dPlayer.toggle();
    }
  });

  AudioCtl.setClipListener((url) => {
    playingUrl = url;
    document.querySelectorAll("[data-play]").forEach((el) => {
      if (el.classList.contains("ak-spk") || el.classList.contains("rt-spk")) {
        el.classList.toggle("is-playing", !!url && el.dataset.play === url);
      }
    });
  });

  window.addEventListener("resize", updateNavSlider);
  if (document.fonts && document.fonts.ready) {
    document.fonts.ready.then(updateNavSlider);
  }

  window.addEventListener("hashchange", () => {
    const h = window.location.hash.replace(/^#/, "");
    const t = ["vocab", "listen", "speak"].includes(h) ? h : "vocab";
    if (t !== route.tab) switchTab(t);
  });

  async function boot() {
    applyTheme();
    try {
      const res = await fetch("data/content.json");
      if (!res.ok) throw new Error("Không tải được giáo trình");
      DATA = await res.json();
    } catch (err) {
      document.getElementById("app").innerHTML = `<div class="boot-loader">Lỗi tải dữ liệu: ${esc(err.message)}</div>`;
      return;
    }

    const saved = Store.get().activeUnit || "u01";
    S.vocSel = getUnit(saved).id;
    S.speakUnit = S.vocSel;
    S.vocKind = learnedMixSets().length ? "mix" : "word";
    buildVocabQueue();

    const h = window.location.hash.replace(/^#/, "");
    const initial = ["vocab", "listen", "speak"].includes(h) ? h : "vocab";
    switchTab(initial, { force: true });

    if ("serviceWorker" in navigator) {
      navigator.serviceWorker.register("sw.js").catch(() => {});
    }
  }

  boot();
})();
