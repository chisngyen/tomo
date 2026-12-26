/* Front Desk English v2 - Flat 4-Tab Study App (Từ vựng | Luyện nghe | Luyện nói | Tra nhanh) */
(() => {
  const Store = window.FDStore;
  const AudioCtl = window.FDAudio;

  const SHORT_NAMES = {
    u01: "1. Đặt phòng",
    u02: "2. Nhận phòng",
    u03: "3. Đánh vần",
    u04: "4. Chỉ đường",
    u05: "5. Yêu cầu phòng",
    u06: "6. Phàn nàn",
    u07: "7. Khẩn cấp",
    u08: "8. Trả phòng"
  };

  let DATA = null;
  let route = { tab: "vocab" }; // vocab | listen | speak | lookup

  let state = {
    // Shared selected hotel topic (u01..u08), plus "due" and "custom" in vocab tab
    topic: "u01",
    vocabTopic: "u01", // "due" | "u01".."u08" | "custom"
    vocabMode: "cards", // "cards" | "type" | "colloc"
    vocabFilter: "all", // "all" | "word" | "colloc"
    vocabQueue: [],
    vocabFlipped: false,
    vocabTyped: "",
    vocabTypeRes: null,
    vocabHint: false,
    collocIdx: 0,
    collocPicked: null,
    collocScore: 0,

    // Listening
    listenLevel: 0, // 0 = A2 cơ bản, 1 = B1 thực chiến
    hideLines: false,
    showVi: true,
    peeked: {},
    quizPicked: {},
    dState: { time: 0, duration: 0, paused: true, index: -1, loopIndex: -1 },

    // Speaking (Roleplay)
    speakMode: "self", // "self" | "choice"
    speakIdx: 0,
    speakHideGuest: false,
    speakRevealed: false,
    speakPicked: null,

    // Lookup
    lookupMode: "phrases", // "phrases" | "nato"
    lookupQuery: "",
    speller: ""
  };

  let dPlayer = null;
  let playingClip = null;
  let toastTimer = 0;

  const ICONS = {
    bell: '<svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 18h16"/><path d="M6 18a6 6 0 0 1 12 0"/><path d="M12 8v2"/><path d="M10 8h4"/></svg>',
    book: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 19.5v-15A2.5 2.5 0 0 1 6.5 2H20v20H6.5a2.5 2.5 0 0 1 0-5H20"/></svg>',
    ear: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 18v-6a9 9 0 0 1 18 0v6"/><path d="M21 19a2 2 0 0 1-2 2h-1a2 2 0 0 1-2-2v-3a2 2 0 0 1 2-2h3zM3 19a2 2 0 0 0 2 2h1a2 2 0 0 0 2-2v-3a2 2 0 0 0-2-2H3z"/></svg>',
    mic: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/></svg>',
    search: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg>',
    vol: '<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M11 5 6 9H2v6h4l5 4V5z"/><path d="M15.5 8.5a5 5 0 0 1 0 7"/><path d="M19 5a9.5 9.5 0 0 1 0 14"/></svg>',
    play: '<svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor"><path d="M8 5.5v13l11-6.5z"/></svg>',
    pause: '<svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor"><rect x="6" y="5" width="4.5" height="14" rx="1.5"/><rect x="13.5" y="5" width="4.5" height="14" rx="1.5"/></svg>',
    prev: '<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="m15 18-6-6 6-6"/></svg>',
    next: '<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="m9 18 6-6-6-6"/></svg>',
    loop: '<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m17 2 4 4-4 4"/><path d="M3 11v-1a4 4 0 0 1 4-4h14"/><path d="m7 22-4-4 4-4"/><path d="M21 13v1a4 4 0 0 1-4 4H3"/></svg>',
    check: '<svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"><path d="M20 6 9 17l-5-5"/></svg>',
    sun: '<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M4.93 19.07l1.41-1.41M17.66 6.34l1.41-1.41"/></svg>',
    moon: '<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z"/></svg>',
    gear: '<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09a1.65 1.65 0 0 0-1-1.51 1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09a1.65 1.65 0 0 0 1.51-1 1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33h.01a1.65 1.65 0 0 0 .99-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82v.01a1.65 1.65 0 0 0 1.51.99H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/></svg>',
    trash: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 6h18"/><path d="M8 6V4h8v2"/><path d="M19 6l-1 14H6L5 6"/></svg>'
  };

  function esc(s) {
    return String(s ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function fmtTime(sec) {
    const t = Math.max(0, Math.floor(sec || 0));
    return `${Math.floor(t / 60)}:${String(t % 60).padStart(2, "0")}`;
  }

  function showToast(msg) {
    const el = document.getElementById("toast");
    if (!el) return;
    el.textContent = msg;
    el.classList.add("is-show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.remove("is-show"), 2200);
  }

  function applyTheme() {
    const t = Store.get().theme;
    document.documentElement.setAttribute("data-theme", t);
    const meta = document.getElementById("meta-theme-color");
    if (meta) meta.setAttribute("content", t === "dark" ? "#000000" : "#f2f2f7");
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

  function unitCards(u) {
    const list = [];
    for (const v of u.vocab) {
      list.push({
        id: v.id,
        kind: "word",
        en: v.w,
        ipa: v.ipa,
        vi: v.vi,
        note: v.note,
        trap: "",
        ex: v.ex,
        ex_vi: v.ex_vi,
        audio: v.audio,
        ex_audio: v.ex_audio
      });
    }
    for (const c of u.collocations) {
      list.push({
        id: c.id,
        kind: "colloc",
        en: c.phrase,
        ipa: "",
        vi: c.vi,
        note: "",
        trap: c.avoid,
        ex: c.ex,
        ex_vi: c.ex_vi,
        audio: c.audio,
        ex_audio: c.ex_audio,
        gap_sentence: c.gap_sentence,
        answer: c.answer,
        options: c.options
      });
    }
    return list;
  }

  function allCards() {
    const out = [];
    for (const u of DATA.units) {
      for (const item of unitCards(u)) {
        out.push({ ...item, unitId: u.id, unitShort: SHORT_NAMES[u.id] });
      }
    }
    for (const mw of Store.get().myWords) {
      out.push({
        id: mw.id,
        kind: "custom",
        unitId: "custom",
        unitShort: "Tự thêm",
        en: mw.w,
        ipa: "",
        vi: mw.vi,
        note: mw.note,
        trap: "",
        ex: "",
        ex_vi: "",
        audio: "",
        ex_audio: ""
      });
    }
    return out;
  }

  function dueCards() {
    const st = Store.get();
    const list = allCards().filter((c) => Store.isDue(c.id));
    list.sort((a, b) => {
      const ra = st.srs[a.id] || {};
      const rb = st.srs[b.id] || {};
      if ((rb.lapses || 0) !== (ra.lapses || 0)) return (rb.lapses || 0) - (ra.lapses || 0);
      return String(ra.due || "").localeCompare(String(rb.due || ""));
    });
    return list;
  }

  function activeVocabList() {
    if (state.vocabTopic === "due") return dueCards();
    if (state.vocabTopic === "custom") return allCards().filter((c) => c.kind === "custom");
    const u = getUnit(state.vocabTopic);
    const items = unitCards(u);
    if (state.vocabFilter === "word") return items.filter((x) => x.kind === "word");
    if (state.vocabFilter === "colloc") return items.filter((x) => x.kind === "colloc");
    return items;
  }

  function activeCollocs() {
    if (state.vocabTopic === "due" || state.vocabTopic === "custom") {
      const all = [];
      for (const u of DATA.units) {
        for (const c of u.collocations) all.push(c);
      }
      return shuffle(all, Store.todayStr()).slice(0, 10);
    }
    return getUnit(state.vocabTopic).collocations;
  }

  function resetVocabSession() {
    const items = activeVocabList();
    state.vocabQueue = items.map((x) => x.id);
    state.vocabFlipped = false;
    state.vocabTyped = "";
    state.vocabTypeRes = null;
    state.vocabHint = false;
    state.collocIdx = 0;
    state.collocPicked = null;
    state.collocScore = 0;
  }

  function stopDialogue() {
    if (dPlayer) {
      dPlayer.destroy();
      dPlayer = null;
    }
    state.dState = { time: 0, duration: 0, paused: true, index: -1, loopIndex: -1 };
  }

  function loadDialogue(unitId, levelIdx) {
    stopDialogue();
    const u = getUnit(unitId);
    const d = u.dialogues[levelIdx] || u.dialogues[0];
    state.listenLevel = levelIdx;
    state.peeked = {};
    if (!d) return;
    dPlayer = AudioCtl.createDialogueController();
    const speed = Store.get().speed || 1;
    state.dState = { time: 0, duration: d.duration || 0, paused: true, index: -1, loopIndex: -1 };
    dPlayer.load(d.audio, d.lines, speed, (st) => {
      const prevIdx = state.dState.index;
      const prevPaused = state.dState.paused;
      const prevLoop = state.dState.loopIndex;
      state.dState = {
        time: st.time,
        duration: st.duration || d.duration || 0,
        paused: st.paused,
        index: st.index,
        loopIndex: st.loopIndex
      };
      syncDialogueDom(prevIdx !== st.index, prevPaused !== st.paused, prevLoop !== st.loopIndex);
    });
  }

  function syncDialogueDom(idxChanged, pausedChanged, loopChanged) {
    const fill = document.getElementById("d-seek-fill");
    const nowEl = document.getElementById("d-time-now");
    const durEl = document.getElementById("d-time-dur");
    const ds = state.dState;
    if (fill && ds.duration > 0) fill.style.width = `${Math.min(100, (ds.time / ds.duration) * 100)}%`;
    if (nowEl) nowEl.textContent = fmtTime(ds.time);
    if (durEl && ds.duration > 0) durEl.textContent = fmtTime(ds.duration);

    if (pausedChanged) {
      const btn = document.getElementById("d-play-btn");
      if (btn) {
        btn.innerHTML = ds.paused ? ICONS.play : ICONS.pause;
        btn.setAttribute("aria-label", ds.paused ? "Phát" : "Tạm dừng");
      }
    }
    if (loopChanged) {
      const lb = document.getElementById("d-loop-btn");
      if (lb) lb.classList.toggle("is-on", ds.loopIndex >= 0);
    }
    if (idxChanged) {
      const box = document.getElementById("d-transcript");
      if (box) {
        box.querySelectorAll(".bubble-row").forEach((row) => {
          const i = Number(row.dataset.lineIdx);
          const on = i === ds.index;
          row.classList.toggle("is-active", on);
          if (on && !ds.paused) {
            const top = row.offsetTop - box.offsetTop;
            if (top < box.scrollTop + 36 || top + row.offsetHeight > box.scrollTop + box.clientHeight - 36) {
              box.scrollTo({ top: Math.max(0, top - 80), behavior: "smooth" });
            }
          }
        });
      }
    }
  }

  function switchTab(tab) {
    if (tab !== "listen") stopDialogue();
    AudioCtl.stopClip();
    route.tab = tab;
    if (tab === "vocab") {
      if (!state.vocabQueue.length && state.vocabTopic !== "custom") resetVocabSession();
    } else if (tab === "listen") {
      loadDialogue(state.topic, state.listenLevel);
    } else if (tab === "speak") {
      state.speakPicked = null;
      state.speakRevealed = false;
    }
    const h = `#${tab}`;
    if (window.location.hash !== h) history.replaceState(null, "", h);
    render();
    window.scrollTo({ top: 0, behavior: "instant" });
  }

  function audioBtn(url, text, label = "Nghe") {
    const on = url && playingClip === url;
    return `<button class="btn-icon ${on ? "is-playing" : ""}" data-play="${esc(url)}" data-say="${esc(text)}" aria-label="${esc(label)}" title="${esc(label)}">${ICONS.vol}</button>`;
  }

  function highlightTerms(text, terms) {
    let html = esc(text);
    if (!terms || !terms.length) return html;
    const sorted = terms
      .map((t) => t.replace(/\.\.\./g, "").trim())
      .filter((t) => t.length >= 3)
      .sort((a, b) => b.length - a.length);
    if (!sorted.length) return html;
    const pat = sorted.map((t) => t.replace(/[.*+?^${}()|[\]\\]/g, "\\$&").replace(/\s+/g, "\\s+"));
    return html.replace(new RegExp(`\\b(${pat.join("|")})\\b`, "gi"), "<mark>$1</mark>");
  }

  function isTopicDoneFor(tab, uid) {
    const s = Store.getUnitSteps(uid);
    if (tab === "vocab") return !!(s.vocab || s.colloc);
    if (tab === "listen") return !!s.listen;
    if (tab === "speak") return !!s.roleplay;
    return false;
  }

  function renderTopicStrip(forTab) {
    const due = dueCards().length;
    const selected = forTab === "vocab" ? state.vocabTopic : state.topic;
    return `
      <div class="topic-strip" role="tablist" aria-label="Chọn chủ đề lễ tân">
        ${forTab === "vocab" && due > 0 ? `
          <button class="topic-pill is-due-tab ${selected === "due" ? "is-active" : ""}" data-topic="due">
            Cần ôn (${due})
          </button>
        ` : ""}
        ${DATA.units.map((u) => {
          const done = isTopicDoneFor(forTab, u.id);
          return `
            <button class="topic-pill ${selected === u.id ? "is-active" : ""}" data-topic="${esc(u.id)}">
              <span class="status-ring ${done ? "is-done" : ""}">${done ? ICONS.check : ""}</span>
              <span>${esc(SHORT_NAMES[u.id])}</span>
            </button>
          `;
        }).join("")}
        ${forTab === "vocab" ? `
          <button class="topic-pill ${selected === "custom" ? "is-active" : ""}" data-topic="custom">
            Tự thêm
          </button>
        ` : ""}
      </div>
    `;
  }

  /* ==================== TAB 1: TỪ VỰNG (WORDS + COLLOCATIONS + SRS + CUSTOM) ==================== */

  function renderVocabTab() {
    if (state.vocabTopic === "custom") {
      const list = Store.get().myWords;
      return `
        ${renderTopicStrip("vocab")}
        <div class="card">
          <div class="list-title" style="margin-bottom:10px">Lưu từ gặp lúc đi làm</div>
          <form id="custom-word-form" class="form-row">
            <input class="field" name="w" required placeholder="Từ hoặc cụm tiếng Anh">
            <input class="field" name="vi" required placeholder="Nghĩa tiếng Việt">
            <input class="field" name="note" placeholder="Ghi chú (không bắt buộc)">
            <button class="btn btn-primary" type="submit">Lưu</button>
          </form>
        </div>
        ${list.length ? `
          <div class="card">
            <div class="list-scroll" style="max-height:none">
              ${list.map((mw) => `
                <div class="item-row" style="cursor:default">
                  ${audioBtn("", mw.w, "Đọc từ")}
                  <div class="item-main">
                    <div class="item-en">${esc(mw.w)}</div>
                    <div class="item-vi">${esc(mw.vi)}${mw.note ? `, ${esc(mw.note)}` : ""}</div>
                  </div>
                  <button class="btn-icon" data-del-custom="${esc(mw.id)}" aria-label="Xóa">${ICONS.trash}</button>
                </div>
              `).join("")}
            </div>
          </div>
        ` : ""}
      `;
    }

    const items = activeVocabList();
    const byId = Object.fromEntries(allCards().map((x) => [x.id, x]));
    const isUnit = state.vocabTopic.startsWith("u");
    const u = isUnit ? getUnit(state.vocabTopic) : null;
    const unitDone = isUnit && isTopicDoneFor("vocab", u.id);
    const masked = state.vocabMode === "type" || state.vocabMode === "colloc";

    let leftBody = "";
    let rightCount = "";

    if (state.vocabMode === "colloc") {
      const colList = activeCollocs();
      const idx = state.collocIdx;
      rightCount = `${Math.min(idx + 1, colList.length)}/${colList.length}`;
      if (idx >= colList.length) {
        leftBody = `
          <div class="done-stage">
            <div class="done-title">Xong bài điền cụm (${state.collocScore}/${colList.length})</div>
            <div class="row wrap" style="justify-content:center;margin-top:4px">
              <button class="btn btn-primary" data-colloc-restart="1">Làm lại</button>
              <button class="btn" data-tab="listen">Sang Luyện nghe</button>
            </div>
          </div>
        `;
      } else {
        const cur = colList[idx];
        const picked = state.collocPicked;
        const opts = shuffle(cur.options, cur.id);
        const blankTxt = picked ? cur.answer : "______";
        const blankCls = picked ? (picked === cur.answer ? "is-ok" : "is-err") : "";
        const sentenceHtml = esc(cur.gap_sentence).replace("___", `<span class="cloze-blank ${blankCls}">${esc(blankTxt)}</span>`);
        leftBody = `
          <div class="card-stage" style="cursor:default;align-items:stretch">
            <div class="card-vi" style="text-align:left;font-size:15px">${esc(cur.vi)}</div>
            <div class="cloze-sentence">${sentenceHtml}</div>
            <div class="opt-grid">
              ${opts.map((opt) => {
                let cls = "";
                if (picked) {
                  if (opt === cur.answer) cls = "is-ok";
                  else if (opt === picked) cls = "is-err";
                }
                return `<button class="opt-btn ${cls}" data-colloc-pick="${esc(opt)}" ${picked ? "disabled" : ""}>${esc(opt)}</button>`;
              }).join("")}
            </div>
            ${picked ? `
              <div class="card-back">
                <div class="card-trap">${esc(cur.avoid)}</div>
                <div class="card-ex">
                  ${audioBtn(cur.ex_audio, cur.ex)}
                  <div>
                    <div class="card-ex-en">${esc(cur.ex)}</div>
                    <div class="card-ex-vi">${esc(cur.ex_vi)}</div>
                  </div>
                </div>
              </div>
            ` : ""}
          </div>
          ${picked ? `<button class="btn btn-primary btn-lg" style="width:100%" data-colloc-next="1">Câu tiếp</button>` : ""}
        `;
      }
    } else {
      const q = state.vocabQueue;
      rightCount = `Còn ${q.length}`;
      const cur = q.length ? byId[q[0]] : null;
      if (!cur) {
        leftBody = `
          <div class="done-stage">
            <div class="done-title">Đã xong lượt này</div>
            <div class="done-sub">${state.vocabTopic === "due" ? "Hết thẻ đến hạn hôm nay." : "Toàn bộ từ và cụm đã được lưu vào lịch ôn nhắc lại."}</div>
            <div class="row wrap" style="justify-content:center;margin-top:4px">
              <button class="btn btn-primary" data-vocab-restart="1">Ôn lại lượt này</button>
              <button class="btn" data-vocab-mode="colloc">Điền cụm Collocation</button>
              <button class="btn" data-tab="listen">Sang Luyện nghe</button>
            </div>
          </div>
        `;
      } else if (state.vocabMode === "cards") {
        leftBody = `
          <div class="card-stage" data-v-flip="1">
            ${audioBtn(cur.audio, cur.en, "Nghe phát âm")}
            <div class="card-word">${esc(cur.en)}</div>
            ${cur.ipa ? `<div class="card-ipa">${esc(cur.ipa)}</div>` : ""}
            ${state.vocabFlipped ? `
              <div class="card-back">
                <div class="card-vi">${esc(cur.vi)}</div>
                ${cur.trap ? `<div class="card-trap">${esc(cur.trap)}</div>` : ""}
                ${cur.note ? `<div class="card-note">${esc(cur.note)}</div>` : ""}
                ${cur.ex ? `
                  <div class="card-ex">
                    ${audioBtn(cur.ex_audio, cur.ex, "Nghe câu mẫu")}
                    <div>
                      <div class="card-ex-en">${esc(cur.ex)}</div>
                      <div class="card-ex-vi">${esc(cur.ex_vi)}</div>
                    </div>
                  </div>
                ` : ""}
              </div>
            ` : ""}
          </div>
          ${state.vocabFlipped ? `
            <div class="grade-row">
              <button class="grade-btn btn-err-soft" data-v-grade="0">Quên</button>
              <button class="grade-btn btn-ok" data-v-grade="1">Nhớ</button>
            </div>
          ` : `
            <button class="btn btn-primary btn-lg" style="width:100%" data-v-flip="1">Xem nghĩa</button>
          `}
        `;
      } else {
        const res = state.vocabTypeRes;
        const hint = state.vocabHint
          ? cur.en.split(" ").map((p) => p[0] + "_".repeat(Math.max(1, p.length - 1))).join(" ")
          : "";
        leftBody = `
          <div class="card-stage" style="cursor:default">
            <div class="card-vi" style="font-size:21px">${esc(cur.vi)}</div>
            ${cur.note ? `<div class="card-note" style="width:100%">${esc(cur.note)}</div>` : ""}
            ${hint ? `<div class="card-ipa" style="font-weight:700;color:var(--accent-text)">${esc(hint)}</div>` : ""}
            <form id="v-type-form" style="width:100%;display:flex;gap:8px;margin-top:4px">
              <input class="type-input" id="v-type-input" autocomplete="off" autocapitalize="off" spellcheck="false"
                placeholder="Gõ tiếng Anh..." value="${esc(state.vocabTyped)}" ${res ? "disabled" : ""}>
              ${res ? "" : `<button class="btn btn-primary" type="submit">Kiểm tra</button>`}
            </form>
            ${res ? `
              <div class="card-back">
                <div class="row-between wrap">
                  <strong style="color:${res.ok ? "var(--ok)" : "var(--err)"}">${res.ok ? "Đúng" : "Chưa đúng"}</strong>
                  <div class="row">
                    <strong>${esc(cur.en)}</strong>
                    ${audioBtn(cur.audio, cur.en)}
                  </div>
                </div>
                ${cur.ex ? `
                  <div class="card-ex">
                    ${audioBtn(cur.ex_audio, cur.ex)}
                    <div>
                      <div class="card-ex-en">${esc(cur.ex)}</div>
                      <div class="card-ex-vi">${esc(cur.ex_vi)}</div>
                    </div>
                  </div>
                ` : ""}
              </div>
            ` : `
              <div class="row wrap" style="justify-content:center">
                <button class="btn btn-sm" type="button" data-v-hint="1">Gợi ý</button>
                <button class="btn btn-sm" type="button" data-play="${esc(cur.audio)}" data-say="${esc(cur.en)}">Nghe phát âm</button>
              </div>
            `}
          </div>
          ${res ? `<button class="btn btn-primary btn-lg" style="width:100%" data-v-type-next="1">Từ tiếp</button>` : ""}
        `;
      }
    }

    return `
      ${renderTopicStrip("vocab")}
      <div class="study-grid">
        <div class="study-card">
          <div class="row-between wrap">
            <div class="seg">
              <button class="seg-btn ${state.vocabMode === "cards" ? "is-active" : ""}" data-vocab-mode="cards">Lật thẻ</button>
              <button class="seg-btn ${state.vocabMode === "type" ? "is-active" : ""}" data-vocab-mode="type">Gõ từ</button>
              <button class="seg-btn ${state.vocabMode === "colloc" ? "is-active" : ""}" data-vocab-mode="colloc">Điền cụm</button>
            </div>
            <span class="count-tag ${state.vocabTopic === "due" ? "is-warn" : ""}">${rightCount}</span>
          </div>
          ${leftBody}
        </div>

        <div class="list-panel ${masked ? "is-masked" : ""}">
          <div class="list-head">
            <div class="list-title">${u ? esc(u.title) : "Thẻ cần ôn hôm nay"}</div>
            ${isUnit ? `
              <button class="status-ring is-big ${unitDone ? "is-done" : ""}" data-toggle-done="vocab"
                aria-label="${unitDone ? "Bỏ đánh dấu đã học" : "Đánh dấu đã học"}" title="${unitDone ? "Đã học" : "Đánh dấu đã học"}">
                ${unitDone ? ICONS.check : ""}
              </button>
            ` : ""}
          </div>
          ${isUnit ? `
            <div class="seg" style="align-self:flex-start">
              <button class="seg-btn ${state.vocabFilter === "all" ? "is-active" : ""}" data-v-filter="all">Tất cả</button>
              <button class="seg-btn ${state.vocabFilter === "word" ? "is-active" : ""}" data-v-filter="word">Từ đơn</button>
              <button class="seg-btn ${state.vocabFilter === "colloc" ? "is-active" : ""}" data-v-filter="colloc">Collocation</button>
            </div>
          ` : ""}
          <div class="list-scroll">
            ${items.map((it) => {
              const st = Store.cardStatus(it.id);
              return `
                <button class="item-row" data-play="${esc(it.audio)}" data-say="${esc(it.en)}">
                  <span class="dot is-${st}"></span>
                  <div class="item-main">
                    <div class="row wrap" style="gap:6px">
                      <span class="item-en">${esc(it.en)}</span>
                      ${it.kind === "colloc" ? `<span class="item-kind">Cụm</span>` : ""}
                    </div>
                    <div class="item-vi">${esc(it.vi)}</div>
                  </div>
                  <span class="btn-icon ${playingClip === it.audio ? "is-playing" : ""}" aria-hidden="true">${ICONS.vol}</span>
                </button>
              `;
            }).join("")}
          </div>
        </div>
      </div>
    `;
  }

  /* ==================== TAB 2: LUYỆN NGHE ==================== */

  function renderListenTab() {
    const u = getUnit(state.topic);
    const d = u.dialogues[state.listenLevel] || u.dialogues[0];
    const st = Store.get();
    const speed = st.speed || 1;
    const ds = state.dState;
    const pickedMap = state.quizPicked[d.id] || {};
    const done = !!st.dialogDone[d.id];

    return `
      ${renderTopicStrip("listen")}
      <div class="listen-grid">
        <div class="player-panel">
          <div class="row-between">
            <div class="seg">
              <button class="seg-btn ${state.listenLevel === 0 ? "is-active" : ""}" data-d-level="0">Cơ bản A2</button>
              <button class="seg-btn ${state.listenLevel === 1 ? "is-active" : ""}" data-d-level="1">Thực chiến B1</button>
            </div>
            <button class="status-ring is-big ${done ? "is-done" : ""}" data-toggle-dialog-done="${esc(d.id)}"
              aria-label="${done ? "Đã nghe" : "Đánh dấu đã nghe"}" title="${done ? "Đã nghe" : "Đánh dấu đã nghe"}">
              ${done ? ICONS.check : ""}
            </button>
          </div>

          <div>
            <div class="list-title">${esc(d.title)}</div>
            <div class="item-vi" style="margin-top:3px">${esc(d.context)}</div>
          </div>

          <div>
            <div class="seek-bar" id="d-seek-bar" role="slider" aria-label="Tiến độ bài nghe">
              <div class="seek-fill" id="d-seek-fill" style="width:${ds.duration > 0 ? Math.min(100, (ds.time / ds.duration) * 100) : 0}%"></div>
            </div>
            <div class="time-row">
              <span id="d-time-now">${fmtTime(ds.time)}</span>
              <span id="d-time-dur">${fmtTime(ds.duration || d.duration)}</span>
            </div>
          </div>

          <div class="transport">
            <button class="btn-icon ${ds.loopIndex >= 0 ? "is-on" : ""}" id="d-loop-btn" data-d-loop="1" title="Lặp câu này" aria-label="Lặp câu này">${ICONS.loop}</button>
            <button class="btn-icon" data-d-jump="-1" title="Câu trước" aria-label="Câu trước">${ICONS.prev}</button>
            <button class="btn-icon is-main" id="d-play-btn" data-d-toggle="1" aria-label="${ds.paused ? "Phát" : "Tạm dừng"}">${ds.paused ? ICONS.play : ICONS.pause}</button>
            <button class="btn-icon" data-d-jump="1" title="Câu sau" aria-label="Câu sau">${ICONS.next}</button>
            <button class="speed-btn" data-d-speed="1" title="Đổi tốc độ">${String(speed).replace(".", ",")}x</button>
          </div>

          <div class="chip-wrap">
            ${d.focus_terms.map((t) => `<button class="term-chip" data-d-term="${esc(t)}">${esc(t)}</button>`).join("")}
          </div>
        </div>

        <div class="transcript-panel">
          <div class="row-between wrap">
            <div class="list-title">Lời thoại</div>
            <div class="row">
              <button class="btn btn-sm ${state.hideLines ? "btn-primary" : ""}" data-d-hide="1">${state.hideLines ? "Hiện lời" : "Ẩn lời"}</button>
              <button class="btn btn-sm ${state.showVi ? "btn-primary" : ""}" data-d-vi="1">${state.showVi ? "Ẩn dịch" : "Hiện dịch"}</button>
            </div>
          </div>

          <div class="transcript-box ${state.hideLines ? "is-hide-lines" : ""}" id="d-transcript">
            ${d.lines.map((ln, idx) => {
              const isR = ln.sp === "R";
              const peek = !!state.peeked[`${d.id}-${idx}`];
              return `
                <div class="bubble-row is-${ln.sp} ${ds.index === idx ? "is-active" : ""} ${peek ? "is-peek" : ""}" data-line-idx="${idx}">
                  <div class="bubble-sp">${isR ? "Lễ tân" : "Khách"}</div>
                  <div class="bubble">
                    <div class="bubble-en">${highlightTerms(ln.en, d.focus_terms)}</div>
                    ${state.showVi && (!state.hideLines || peek) ? `<div class="bubble-vi">${esc(ln.vi)}</div>` : ""}
                  </div>
                </div>
              `;
            }).join("")}
          </div>

          <div class="list-title" style="margin-top:4px">Nghe hiểu</div>
          <div class="quiz-list">
            ${d.quiz.map((q, qi) => {
              const picked = pickedMap[qi];
              return `
                <div class="quiz-card">
                  <div class="quiz-q">${qi + 1}. ${esc(q.q)}</div>
                  <div class="quiz-opts">
                    ${q.options.map((opt, oi) => {
                      let cls = "";
                      if (picked !== undefined) {
                        if (oi === q.ans) cls = "is-ok";
                        else if (oi === picked) cls = "is-err";
                      }
                      return `<button class="quiz-opt ${cls}" data-d-quiz="${qi}" data-d-opt="${oi}" ${picked !== undefined ? "disabled" : ""}>${esc(opt)}</button>`;
                    }).join("")}
                  </div>
                  ${picked !== undefined ? `
                    <div class="quiz-explain">
                      <span>${esc(q.explain)}</span>
                      <button class="btn btn-sm" data-d-evidence="${q.line_idx}">Nghe lại câu này</button>
                    </div>
                  ` : ""}
                </div>
              `;
            }).join("")}
          </div>
        </div>
      </div>
    `;
  }

  /* ==================== TAB 3: LUYỆN NÓI (PHẢN XẠ TẠI QUẦY) ==================== */

  function renderSpeakTab() {
    const u = getUnit(state.topic);
    const items = u.roleplays;
    const idx = Math.max(0, Math.min(items.length - 1, state.speakIdx));
    const cur = items[idx];
    const isSelf = state.speakMode === "self";
    const choices = shuffle(cur.choices, cur.id);
    const done = !!Store.get().roleDone[cur.id];

    return `
      ${renderTopicStrip("speak")}
      <div class="speak-shell">
        <div class="study-card">
          <div class="row-between wrap">
            <div class="seg">
              <button class="seg-btn ${isSelf ? "is-active" : ""}" data-s-mode="self">Tự nói</button>
              <button class="seg-btn ${!isSelf ? "is-active" : ""}" data-s-mode="choice">Chọn câu</button>
            </div>
            <div class="pager">
              <button class="btn-icon" data-s-jump="-1" aria-label="Tình huống trước">${ICONS.prev}</button>
              <span class="pager-num">${idx + 1}/${items.length}</span>
              <button class="btn-icon" data-s-jump="1" aria-label="Tình huống sau">${ICONS.next}</button>
            </div>
          </div>

          <div style="font-size:15.5px;font-weight:700">${esc(cur.situation)}</div>

          <div class="guest-card">
            <div class="row-between wrap">
              <div class="row">
                ${audioBtn(cur.guest_audio, cur.guest_en, "Nghe khách nói")}
                <strong style="font-size:13.5px">Khách nói</strong>
              </div>
              <button class="btn btn-sm" data-s-hide="1">${state.speakHideGuest ? "Hiện chữ" : "Ẩn chữ"}</button>
            </div>
            <div class="guest-quote ${state.speakHideGuest ? "is-blur" : ""}">${esc(cur.guest_en)}</div>
            ${state.speakHideGuest ? "" : `<div class="item-vi">${esc(cur.guest_vi)}</div>`}
          </div>

          ${isSelf ? `
            ${!state.speakRevealed ? `
              <button class="btn btn-primary btn-lg" style="width:100%" data-s-reveal="1">Xem và nghe câu mẫu</button>
            ` : `
              <div class="compare-grid">
                <div class="compare-box is-avoid">
                  <span class="compare-label">Đừng nói</span>
                  <div style="font-weight:600">${esc(cur.avoid_en)}</div>
                  <div class="item-vi">${esc(cur.avoid_why)}</div>
                </div>
                <div class="compare-box is-model">
                  <div class="row-between">
                    <span class="compare-label">Câu chuẩn lễ tân</span>
                    ${audioBtn(cur.model_audio, cur.model_en, "Nghe câu chuẩn")}
                  </div>
                  <div style="font-weight:600">${esc(cur.model_en)}</div>
                  <div class="item-vi">${esc(cur.model_vi)}</div>
                </div>
              </div>
              <div class="grade-row">
                <button class="grade-btn btn-err-soft" data-s-grade="0">Còn khựng</button>
                <button class="grade-btn btn-ok" data-s-grade="1">${done ? "Vẫn chắc" : "Nói được"}</button>
              </div>
            `}
          ` : `
            <div class="choice-stack">
              ${choices.map((ch, ci) => {
                let cls = "";
                if (state.speakPicked !== null) {
                  if (ch.ok) cls = "is-ok";
                  else if (ci === state.speakPicked) cls = "is-err";
                }
                return `
                  <button class="role-choice ${cls}" data-s-pick="${ci}" ${state.speakPicked !== null ? "disabled" : ""}>
                    <div>${esc(ch.en)}</div>
                    ${state.speakPicked !== null ? `<span class="role-why">${esc(ch.why)}</span>` : ""}
                  </button>
                `;
              }).join("")}
            </div>
            ${state.speakPicked !== null ? `
              <div class="compare-box is-model">
                <div class="row-between">
                  <span class="compare-label">Nghe lại câu chuẩn</span>
                  ${audioBtn(cur.model_audio, cur.model_en, "Nghe câu chuẩn")}
                </div>
                <div style="font-weight:600">${esc(cur.model_en)}</div>
                <div class="item-vi">${esc(cur.model_vi)}</div>
              </div>
              <button class="btn btn-primary btn-lg" style="width:100%" data-s-jump="1">Tình huống tiếp</button>
            ` : ""}
          `}
        </div>
      </div>
    `;
  }

  /* ==================== TAB 4: TRA NHANH & BẢNG NATO ==================== */

  function renderLookupTab() {
    if (state.lookupMode === "nato") {
      const natoMap = Object.fromEntries(DATA.nato.items.map((x) => [x.letter, x]));
      const chars = state.speller.toUpperCase().replace(/[^A-Z0-9]/g, "").split("");
      return `
        <div class="row-between wrap">
          <div class="seg">
            <button class="seg-btn" data-l-mode="phrases">Câu mẫu quầy</button>
            <button class="seg-btn is-active" data-l-mode="nato">Đánh vần NATO</button>
          </div>
        </div>

        <div class="card">
          <div class="row wrap">
            <input class="field" id="speller-input" style="max-width:340px;font-weight:700;letter-spacing:0.06em"
              placeholder="Gõ tên khách hoặc mã đặt phòng (vd: SCHMIDT)" value="${esc(state.speller)}">
            ${chars.length ? `<button class="btn btn-primary" data-spell-play="1">Đọc từng chữ</button>` : ""}
          </div>
          ${chars.length ? `
            <div class="speller-result">
              ${chars.map((ch) => {
                const it = natoMap[ch];
                return it
                  ? `<button class="speller-chip" data-play="${esc(it.audio)}" data-say="${esc(it.sample)}"><b>${ch}</b> ${esc(it.word)}</button>`
                  : `<span class="speller-chip"><b>${ch}</b></span>`;
              }).join("")}
            </div>
          ` : ""}
        </div>

        <div class="nato-grid">
          ${DATA.nato.items.map((it) => `
            <button class="nato-tile" data-play="${esc(it.audio)}" data-say="${esc(it.sample)}">
              <span class="nato-letter">${esc(it.letter)}</span>
              <div>
                <div style="font-size:14px;font-weight:700">${esc(it.word)}</div>
                <div class="item-vi" style="font-size:11.5px">${esc(it.ipa)}</div>
              </div>
            </button>
          `).join("")}
        </div>
      `;
    }

    const q = state.lookupQuery.trim().toLowerCase();
    const hits = [];
    for (const u of DATA.units) {
      for (const r of u.roleplays) {
        const hay = `${r.situation} ${r.model_en} ${r.model_vi} ${u.title}`.toLowerCase();
        if (!q || hay.includes(q)) hits.push({ en: r.model_en, vi: r.model_vi, tag: "Câu mẫu", audio: r.model_audio });
      }
      for (const c of u.collocations) {
        const hay = `${c.phrase} ${c.vi} ${c.ex} ${c.ex_vi}`.toLowerCase();
        if (!q || hay.includes(q)) hits.push({ en: c.phrase, vi: c.vi, tag: "Collocation", audio: c.audio });
      }
      for (const v of u.vocab) {
        const hay = `${v.w} ${v.vi} ${v.ex} ${v.ex_vi}`.toLowerCase();
        if (!q || hay.includes(q)) hits.push({ en: v.w, vi: v.vi, tag: "Từ vựng", audio: v.audio });
      }
    }

    const shown = hits.slice(0, 50);
    return `
      <div class="row wrap">
        <input class="search-input" id="lookup-search"
          placeholder="Tìm theo tiếng Việt hoặc Anh (cọc, máy lạnh, sớm, hóa đơn)..." value="${esc(state.lookupQuery)}">
        <div class="seg">
          <button class="seg-btn is-active" data-l-mode="phrases">Câu mẫu quầy</button>
          <button class="seg-btn" data-l-mode="nato">Đánh vần NATO</button>
        </div>
      </div>

      <div class="card">
        <div class="list-scroll" style="max-height:none">
          ${shown.length ? shown.map((it) => `
            <button class="item-row" data-play="${esc(it.audio)}" data-say="${esc(it.en)}">
              <span class="btn-icon ${playingClip === it.audio ? "is-playing" : ""}" aria-hidden="true">${ICONS.vol}</span>
              <div class="item-main">
                <div class="item-en">${esc(it.en)}</div>
                <div class="item-vi">${esc(it.vi)}</div>
              </div>
              <span class="item-kind">${esc(it.tag)}</span>
            </button>
          `).join("") : `<div style="padding:18px;text-align:center;color:var(--sub)">Không có kết quả khớp.</div>`}
        </div>
      </div>
    `;
  }

  /* ==================== CHROME & RENDER ==================== */

  function render() {
    if (!DATA) return;
    const due = dueCards().length;
    const isDark = Store.get().theme === "dark";
    const tabs = [
      ["vocab", "Từ vựng", ICONS.book, due],
      ["listen", "Luyện nghe", ICONS.ear, 0],
      ["speak", "Luyện nói", ICONS.mic, 0],
      ["lookup", "Tra nhanh", ICONS.search, 0]
    ];

    let body = "";
    if (route.tab === "vocab") body = renderVocabTab();
    else if (route.tab === "listen") body = renderListenTab();
    else if (route.tab === "speak") body = renderSpeakTab();
    else body = renderLookupTab();

    const prevScroll = document.getElementById("d-transcript")?.scrollTop ?? 0;
    document.getElementById("app").innerHTML = `
      <header class="topbar">
        <div class="topbar-inner">
          <div class="brand">
            <div class="brand-mark">${ICONS.bell}</div>
            <div class="brand-title">Front Desk</div>
          </div>

          <nav class="top-nav" aria-label="Mục chính">
            ${tabs.map(([id, label, icon, badge]) => `
              <button class="top-tab ${route.tab === id ? "is-active" : ""}" data-tab="${id}">
                ${icon}<span>${label}</span>
                ${badge > 0 ? `<span class="tab-due">${badge > 99 ? "99+" : badge}</span>` : ""}
              </button>
            `).join("")}
          </nav>

          <div class="top-actions">
            <button class="btn-icon" data-toggle-theme="1" aria-label="Đổi nền sáng tối">${isDark ? ICONS.sun : ICONS.moon}</button>
            <button class="btn-icon" data-open-settings="1" aria-label="Sao lưu và cài app">${ICONS.gear}</button>
          </div>
        </div>
      </header>

      <main class="main">${body}</main>

      <nav class="bottom-nav" aria-label="Điều hướng điện thoại">
        ${tabs.map(([id, label, icon, badge]) => `
          <button class="bnav-btn ${route.tab === id ? "is-active" : ""}" data-tab="${id}">
            ${icon}<span>${label}</span>
            ${badge > 0 ? `<span class="bnav-dot">${badge > 99 ? "99+" : badge}</span>` : ""}
          </button>
        `).join("")}
      </nav>
    `;

    const tr = document.getElementById("d-transcript");
    if (tr && prevScroll) tr.scrollTop = prevScroll;

    if (route.tab === "vocab" && state.vocabMode === "type" && !state.vocabTypeRes && state.vocabTopic !== "custom") {
      document.getElementById("v-type-input")?.focus();
    }
  }

  /* ==================== SETTINGS MODAL ==================== */

  function openSettingsModal() {
    const code = Store.exportCode();
    const root = document.getElementById("modal-root");
    root.innerHTML = `
      <div class="modal-backdrop">
        <div class="modal-sheet">
          <div class="row-between">
            <div class="list-title">Sao lưu và cài app</div>
            <button class="btn btn-sm" data-close-modal="1">Đóng</button>
          </div>

          <div class="card-note">
            <strong>Cài ra màn hình chính điện thoại:</strong><br>
            iPhone Safari: nút Chia sẻ ở đáy, chọn Thêm vào MH chính.<br>
            Android Chrome: menu 3 chấm góc trên, chọn Thêm vào màn hình chính.
          </div>

          <div>
            <div style="font-size:13.5px;font-weight:700;margin-bottom:6px">Chuyển tiến độ sang máy khác</div>
            <textarea class="code-area" id="backup-code-box" spellcheck="false">${esc(code)}</textarea>
            <div class="row wrap" style="margin-top:8px">
              <button class="btn btn-primary btn-sm" id="btn-copy-code">Chép mã</button>
              <button class="btn btn-sm" id="btn-import-code">Khôi phục từ mã</button>
            </div>
          </div>

          <div class="row-between" style="border-top:1px solid var(--raised);padding-top:12px">
            <span class="item-vi">Xóa lịch học trên máy này</span>
            <button class="btn btn-err-soft btn-sm" id="btn-reset-all">Đặt lại</button>
          </div>
        </div>
      </div>
    `;

    document.getElementById("btn-copy-code").onclick = async () => {
      try {
        await navigator.clipboard.writeText(Store.exportCode());
        showToast("Đã chép mã sao lưu");
      } catch {
        const box = document.getElementById("backup-code-box");
        box.select();
        document.execCommand("copy");
        showToast("Đã chọn mã để sao chép");
      }
    };

    document.getElementById("btn-import-code").onclick = () => {
      try {
        Store.importCode(document.getElementById("backup-code-box").value);
        applyTheme();
        root.innerHTML = "";
        resetVocabSession();
        showToast("Đã khôi phục tiến độ");
        render();
      } catch (err) {
        showToast(err.message || "Mã không hợp lệ");
      }
    };

    document.getElementById("btn-reset-all").onclick = () => {
      if (!window.confirm("Xóa toàn bộ tiến độ trên máy này?")) return;
      Store.resetAll();
      root.innerHTML = "";
      state.vocabTopic = "u01";
      state.topic = "u01";
      resetVocabSession();
      showToast("Đã đặt lại tiến độ");
      render();
    };
  }

  /* ==================== EVENTS ==================== */

  document.addEventListener("click", (e) => {
    if (e.target.classList.contains("modal-backdrop") || e.target.closest("[data-close-modal]")) {
      document.getElementById("modal-root").innerHTML = "";
      return;
    }

    const playEl = e.target.closest("[data-play]");
    if (playEl) {
      e.stopPropagation();
      AudioCtl.playClip(playEl.dataset.play, playEl.dataset.say || "");
      return;
    }

    const tabEl = e.target.closest("[data-tab]");
    if (tabEl) {
      switchTab(tabEl.dataset.tab);
      return;
    }

    const themeEl = e.target.closest("[data-toggle-theme]");
    if (themeEl) {
      Store.setTheme(Store.get().theme === "dark" ? "light" : "dark");
      applyTheme();
      render();
      return;
    }

    const gearEl = e.target.closest("[data-open-settings]");
    if (gearEl) {
      openSettingsModal();
      return;
    }

    /* Topic strip */
    const topicEl = e.target.closest("[data-topic]");
    if (topicEl) {
      const t = topicEl.dataset.topic;
      if (route.tab === "vocab") {
        state.vocabTopic = t;
        if (t.startsWith("u")) {
          state.topic = t;
          Store.setActiveUnit(t);
        }
        resetVocabSession();
      } else if (route.tab === "listen") {
        state.topic = t;
        Store.setActiveUnit(t);
        loadDialogue(t, state.listenLevel);
      } else if (route.tab === "speak") {
        state.topic = t;
        Store.setActiveUnit(t);
        state.speakIdx = 0;
        state.speakPicked = null;
        state.speakRevealed = false;
      }
      render();
      return;
    }

    /* Vocab */
    const vMode = e.target.closest("[data-vocab-mode]");
    if (vMode) {
      state.vocabMode = vMode.dataset.vocabMode;
      state.vocabFlipped = false;
      state.vocabTyped = "";
      state.vocabTypeRes = null;
      state.vocabHint = false;
      if (state.vocabMode === "colloc" && state.collocIdx >= activeCollocs().length) {
        state.collocIdx = 0;
        state.collocPicked = null;
        state.collocScore = 0;
      }
      render();
      return;
    }

    const vFilter = e.target.closest("[data-v-filter]");
    if (vFilter) {
      state.vocabFilter = vFilter.dataset.vFilter;
      resetVocabSession();
      render();
      return;
    }

    const toggleDone = e.target.closest("[data-toggle-done]");
    if (toggleDone && state.vocabTopic.startsWith("u")) {
      const now = !isTopicDoneFor("vocab", state.vocabTopic);
      Store.setUnitStep(state.vocabTopic, "vocab", now);
      Store.setUnitStep(state.vocabTopic, "colloc", now);
      render();
      return;
    }

    const vFlip = e.target.closest("[data-v-flip]");
    if (vFlip && !state.vocabFlipped) {
      state.vocabFlipped = true;
      const cur = allCards().find((x) => x.id === state.vocabQueue[0]);
      if (cur) AudioCtl.playClip(cur.audio, cur.en);
      render();
      return;
    }

    const vGrade = e.target.closest("[data-v-grade]");
    if (vGrade) {
      const ok = vGrade.dataset.vGrade === "1";
      const id = state.vocabQueue.shift();
      if (id) {
        Store.gradeCard(id, ok);
        if (!ok) state.vocabQueue.push(id);
      }
      state.vocabFlipped = false;
      if (!state.vocabQueue.length && state.vocabTopic.startsWith("u")) {
        Store.setUnitStep(state.vocabTopic, "vocab", true);
      }
      render();
      return;
    }

    const vRestart = e.target.closest("[data-vocab-restart]");
    if (vRestart) {
      resetVocabSession();
      render();
      return;
    }

    const vHint = e.target.closest("[data-v-hint]");
    if (vHint) {
      state.vocabHint = true;
      render();
      return;
    }

    const vTypeNext = e.target.closest("[data-v-type-next]");
    if (vTypeNext) {
      const id = state.vocabQueue.shift();
      if (id && state.vocabTypeRes) {
        Store.gradeCard(id, state.vocabTypeRes.ok);
        if (!state.vocabTypeRes.ok) state.vocabQueue.push(id);
      }
      state.vocabTyped = "";
      state.vocabTypeRes = null;
      state.vocabHint = false;
      if (!state.vocabQueue.length && state.vocabTopic.startsWith("u")) {
        Store.setUnitStep(state.vocabTopic, "vocab", true);
      }
      render();
      return;
    }

    const cPick = e.target.closest("[data-colloc-pick]");
    if (cPick) {
      const cur = activeCollocs()[state.collocIdx];
      const val = cPick.dataset.collocPick;
      state.collocPicked = val;
      const ok = val === cur.answer;
      if (ok) state.collocScore += 1;
      Store.gradeCard(cur.id, ok);
      AudioCtl.playClip(cur.ex_audio, cur.ex);
      render();
      return;
    }

    const cNext = e.target.closest("[data-colloc-next]");
    if (cNext) {
      state.collocIdx += 1;
      state.collocPicked = null;
      if (state.collocIdx >= activeCollocs().length && state.vocabTopic.startsWith("u")) {
        Store.setUnitStep(state.vocabTopic, "colloc", true);
      }
      render();
      return;
    }

    const cRestart = e.target.closest("[data-colloc-restart]");
    if (cRestart) {
      state.collocIdx = 0;
      state.collocPicked = null;
      state.collocScore = 0;
      render();
      return;
    }

    const delCustom = e.target.closest("[data-del-custom]");
    if (delCustom) {
      Store.deleteCustomWord(delCustom.dataset.delCustom);
      showToast("Đã xóa");
      render();
      return;
    }

    /* Listening */
    const dLevel = e.target.closest("[data-d-level]");
    if (dLevel) {
      loadDialogue(state.topic, Number(dLevel.dataset.dLevel));
      render();
      return;
    }

    const dToggleDone = e.target.closest("[data-toggle-dialog-done]");
    if (dToggleDone) {
      const did = dToggleDone.dataset.toggleDialogDone;
      const u = getUnit(state.topic);
      const st = Store.get();
      if (st.dialogDone[did]) {
        delete st.dialogDone[did];
        Store.setUnitStep(u.id, "listen", u.dialogues.every((x) => !!st.dialogDone[x.id]));
      } else {
        Store.markDialogue(did, u.id, 3, 3, u.dialogues);
      }
      render();
      return;
    }

    const dToggle = e.target.closest("[data-d-toggle]");
    if (dToggle && dPlayer) { dPlayer.toggle(); return; }

    const dJump = e.target.closest("[data-d-jump]");
    if (dJump && dPlayer) { dPlayer.jumpLine(Number(dJump.dataset.dJump)); return; }

    const dLoop = e.target.closest("[data-d-loop]");
    if (dLoop && dPlayer) {
      const idx = dPlayer.toggleLoop();
      showToast(idx >= 0 ? "Lặp câu hiện tại" : "Tắt lặp câu");
      return;
    }

    const dSpeed = e.target.closest("[data-d-speed]");
    if (dSpeed && dPlayer) {
      const speeds = [0.75, 0.85, 1, 1.15];
      const cur = Store.get().speed || 1;
      const next = speeds[(speeds.indexOf(cur) + 1) % speeds.length];
      Store.setSpeed(next);
      dPlayer.setSpeed(next);
      dSpeed.textContent = `${String(next).replace(".", ",")}x`;
      return;
    }

    const seek = e.target.closest("#d-seek-bar");
    if (seek && dPlayer) {
      const r = seek.getBoundingClientRect();
      const ratio = Math.max(0, Math.min(1, (e.clientX - r.left) / r.width));
      const d = getUnit(state.topic).dialogues[state.listenLevel];
      dPlayer.seek(ratio * (state.dState.duration || d.duration || 1), !state.dState.paused);
      return;
    }

    const dHide = e.target.closest("[data-d-hide]");
    if (dHide) {
      state.hideLines = !state.hideLines;
      state.peeked = {};
      render();
      return;
    }

    const dVi = e.target.closest("[data-d-vi]");
    if (dVi) {
      state.showVi = !state.showVi;
      render();
      return;
    }

    const bubble = e.target.closest(".bubble-row[data-line-idx]");
    if (bubble && dPlayer) {
      const idx = Number(bubble.dataset.lineIdx);
      const d = getUnit(state.topic).dialogues[state.listenLevel];
      if (state.hideLines) {
        state.peeked[`${d.id}-${idx}`] = true;
        bubble.classList.add("is-peek");
      }
      dPlayer.playLine(idx);
      return;
    }

    const chip = e.target.closest("[data-d-term]");
    if (chip && dPlayer) {
      const term = chip.dataset.dTerm.replace(/\.\.\./g, "").trim().toLowerCase();
      const d = getUnit(state.topic).dialogues[state.listenLevel];
      let target = d.lines.findIndex((ln) => ln.en.toLowerCase().includes(term));
      if (target < 0) target = d.lines.findIndex((ln) => ln.en.toLowerCase().includes(term.split(" ")[0]));
      if (target >= 0) dPlayer.playLine(target);
      return;
    }

    const dQuiz = e.target.closest("[data-d-quiz]");
    if (dQuiz) {
      const u = getUnit(state.topic);
      const d = u.dialogues[state.listenLevel];
      const qi = Number(dQuiz.dataset.dQuiz);
      const oi = Number(dQuiz.dataset.dOpt);
      if (!state.quizPicked[d.id]) state.quizPicked[d.id] = {};
      state.quizPicked[d.id][qi] = oi;
      const picked = state.quizPicked[d.id];
      if (d.quiz.every((_, i) => picked[i] !== undefined)) {
        const sc = d.quiz.reduce((acc, q, i) => acc + (picked[i] === q.ans ? 1 : 0), 0);
        Store.markDialogue(d.id, u.id, sc, d.quiz.length, u.dialogues);
      }
      render();
      return;
    }

    const dEv = e.target.closest("[data-d-evidence]");
    if (dEv && dPlayer) {
      const lineIdx = Number(dEv.dataset.dEvidence);
      const d = getUnit(state.topic).dialogues[state.listenLevel];
      state.peeked[`${d.id}-${lineIdx}`] = true;
      dPlayer.playLine(lineIdx);
      document.querySelector(`.bubble-row[data-line-idx="${lineIdx}"]`)?.classList.add("is-peek");
      return;
    }

    /* Speaking */
    const sMode = e.target.closest("[data-s-mode]");
    if (sMode) {
      state.speakMode = sMode.dataset.sMode;
      state.speakPicked = null;
      state.speakRevealed = false;
      render();
      return;
    }

    const sJump = e.target.closest("[data-s-jump]");
    if (sJump) {
      const items = getUnit(state.topic).roleplays;
      state.speakIdx = (state.speakIdx + Number(sJump.dataset.sJump) + items.length) % items.length;
      state.speakPicked = null;
      state.speakRevealed = false;
      render();
      return;
    }

    const sHide = e.target.closest("[data-s-hide]");
    if (sHide) {
      state.speakHideGuest = !state.speakHideGuest;
      render();
      return;
    }

    const sReveal = e.target.closest("[data-s-reveal]");
    if (sReveal) {
      state.speakRevealed = true;
      const cur = getUnit(state.topic).roleplays[state.speakIdx];
      if (cur) AudioCtl.playClip(cur.model_audio, cur.model_en);
      render();
      return;
    }

    const sGrade = e.target.closest("[data-s-grade]");
    if (sGrade) {
      const ok = sGrade.dataset.sGrade === "1";
      const u = getUnit(state.topic);
      const cur = u.roleplays[state.speakIdx];
      if (ok && cur) Store.markRoleplay(cur.id, u.id, u.roleplays);
      state.speakIdx = (state.speakIdx + 1) % u.roleplays.length;
      state.speakRevealed = false;
      render();
      return;
    }

    const sPick = e.target.closest("[data-s-pick]");
    if (sPick) {
      const u = getUnit(state.topic);
      const cur = u.roleplays[state.speakIdx];
      state.speakPicked = Number(sPick.dataset.sPick);
      Store.markRoleplay(cur.id, u.id, u.roleplays);
      AudioCtl.playClip(cur.model_audio, cur.model_en);
      render();
      return;
    }

    /* Lookup */
    const lMode = e.target.closest("[data-l-mode]");
    if (lMode) {
      state.lookupMode = lMode.dataset.lMode;
      render();
      return;
    }

    const spellPlay = e.target.closest("[data-spell-play]");
    if (spellPlay) {
      const map = Object.fromEntries(DATA.nato.items.map((x) => [x.letter, x]));
      const chars = state.speller.toUpperCase().replace(/[^A-Z0-9]/g, "").split("");
      const text = chars.map((ch) => (map[ch] ? `${ch} as in ${map[ch].word}` : ch)).join(", ");
      AudioCtl.speakFallback(text);
      return;
    }
  });

  document.addEventListener("input", (e) => {
    if (e.target.id === "v-type-input") {
      state.vocabTyped = e.target.value;
    } else if (e.target.id === "lookup-search") {
      state.lookupQuery = e.target.value;
      const pos = e.target.selectionStart;
      render();
      const el = document.getElementById("lookup-search");
      if (el) { el.focus(); el.setSelectionRange(pos, pos); }
    } else if (e.target.id === "speller-input") {
      state.speller = e.target.value;
      const pos = e.target.selectionStart;
      render();
      const el = document.getElementById("speller-input");
      if (el) { el.focus(); el.setSelectionRange(pos, pos); }
    }
  });

  document.addEventListener("submit", (e) => {
    if (e.target.id === "v-type-form") {
      e.preventDefault();
      const cur = allCards().find((x) => x.id === state.vocabQueue[0]);
      if (!cur) return;
      const norm = (s) => s.trim().toLowerCase().replace(/[-\u2013\u2014]/g, " ").replace(/\s+/g, " ");
      state.vocabTypeRes = { ok: norm(state.vocabTyped) === norm(cur.en) };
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
      showToast(`Đã lưu "${w}"`);
      render();
    }
  });

  document.addEventListener("keydown", (e) => {
    const tag = document.activeElement?.tagName;
    if (tag === "INPUT" || tag === "TEXTAREA") return;
    if (document.getElementById("modal-root").innerHTML) {
      if (e.key === "Escape") document.getElementById("modal-root").innerHTML = "";
      return;
    }
    if (route.tab === "vocab" && state.vocabMode === "cards" && state.vocabQueue.length) {
      if (e.code === "Space") {
        e.preventDefault();
        if (!state.vocabFlipped) document.querySelector("[data-v-flip]")?.click();
      } else if (e.key === "1" && state.vocabFlipped) {
        document.querySelector('[data-v-grade="0"]')?.click();
      } else if (e.key === "2" && state.vocabFlipped) {
        document.querySelector('[data-v-grade="1"]')?.click();
      } else if (e.key.toLowerCase() === "r") {
        document.querySelector(".card-stage [data-play]")?.click();
      }
    } else if (route.tab === "listen" && dPlayer && e.code === "Space") {
      e.preventDefault();
      dPlayer.toggle();
    }
  });

  AudioCtl.setClipListener((url) => {
    playingClip = url;
    document.querySelectorAll("[data-play]").forEach((btn) => {
      if (btn.classList.contains("btn-icon")) {
        btn.classList.toggle("is-playing", !!url && btn.dataset.play === url);
      }
    });
  });

  window.addEventListener("hashchange", () => {
    const h = window.location.hash.replace(/^#/, "");
    const t = ["vocab", "listen", "speak", "lookup"].includes(h) ? h : "vocab";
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
    state.topic = getUnit(saved).id;
    state.vocabTopic = state.topic;
    resetVocabSession();

    const h = window.location.hash.replace(/^#/, "");
    const initial = ["vocab", "listen", "speak", "lookup"].includes(h) ? h : "vocab";
    switchTab(initial);

    if ("serviceWorker" in navigator) {
      navigator.serviceWorker.register("sw.js").catch(() => {});
    }
  }

  boot();
})();
