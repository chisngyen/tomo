/* Front Desk English - Main Application */
(() => {
  const Store = window.FDStore;
  const AudioCtl = window.FDAudio;

  let DATA = null;
  let route = { tab: "today", unitId: "u01", step: "vocab" };
  let session = {
    vocabMode: "cards",
    vocabQueue: [],
    vocabFlipped: false,
    vocabTyped: "",
    vocabTypeResult: null,
    vocabHint: false,

    collocMode: "cards",
    collocQueue: [],
    collocFlipped: false,
    collocQuizIdx: 0,
    collocQuizPicked: null,
    collocQuizScore: 0,

    dialogueIdx: 0,
    hideLines: false,
    showVi: true,
    peekedLines: {},
    quizPicked: {},
    dState: { time: 0, duration: 0, paused: true, index: -1, loopIndex: -1 },

    roleMode: "choice",
    roleIdx: 0,
    roleHideGuest: false,
    rolePicked: null,
    roleRevealed: false,
    roleQueue: [],

    reviewSub: "srs",
    reviewQueue: [],
    reviewFlipped: false,
    reviewExtra: false,
    mixQuizItems: [],
    mixQuizIdx: 0,
    mixQuizPicked: null,
    mixQuizScore: 0,

    lookupSub: "phrasebook",
    lookupQuery: "",
    lookupFilter: "all",
    spellerInput: ""
  };

  let dPlayer = null;
  let playingClipUrl = null;
  let toastTimer = 0;

  const ICONS = {
    bell: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 18h16"/><path d="M6 18a6 6 0 0 1 12 0"/><path d="M12 8v2"/><path d="M10 8h4"/></svg>',
    home: '<svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 10.5 12 3l9 7.5"/><path d="M5 10v10h14V10"/></svg>',
    map: '<svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="16" rx="3"/><path d="M7 9h10M7 13h6M7 17h4"/></svg>',
    repeat: '<svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m17 2 4 4-4 4"/><path d="M3 11v-1a4 4 0 0 1 4-4h14"/><path d="m7 22-4-4 4-4"/><path d="M21 13v1a4 4 0 0 1-4 4H3"/></svg>',
    search: '<svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg>',
    vol: '<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M11 5 6 9H2v6h4l5 4V5z"/><path d="M15.5 8.5a5 5 0 0 1 0 7"/><path d="M19 5a9.5 9.5 0 0 1 0 14"/></svg>',
    play: '<svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor"><path d="M8 5.5v13l11-6.5z"/></svg>',
    pause: '<svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor"><rect x="6" y="5" width="4.5" height="14" rx="1.5"/><rect x="13.5" y="5" width="4.5" height="14" rx="1.5"/></svg>',
    prev: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="m15 18-6-6 6-6"/></svg>',
    next: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="m9 18 6-6-6-6"/></svg>',
    check: '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"><path d="M20 6 9 17l-5-5"/></svg>',
    back: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="m15 18-6-6 6-6"/></svg>',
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
    const m = Math.floor(t / 60);
    const s = String(t % 60).padStart(2, "0");
    return `${m}:${s}`;
  }

  function showToast(msg) {
    const el = document.getElementById("toast");
    if (!el) return;
    el.textContent = msg;
    el.classList.add("is-show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.remove("is-show"), 2400);
  }

  function applyTheme() {
    const theme = Store.get().theme;
    document.documentElement.setAttribute("data-theme", theme);
    const meta = document.getElementById("meta-theme-color");
    if (meta) meta.setAttribute("content", theme === "dark" ? "#000000" : "#f2f2f7");
  }

  function allCardsCatalog() {
    const list = [];
    for (const u of DATA.units) {
      for (const v of u.vocab) {
        list.push({
          id: v.id,
          kind: "vocab",
          unitId: u.id,
          unitCode: u.code,
          en: v.w,
          sub: `${v.pos} · ${v.ipa}`,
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
          unitId: u.id,
          unitCode: u.code,
          en: c.phrase,
          sub: c.pattern,
          vi: c.vi,
          note: "",
          trap: c.avoid,
          ex: c.ex,
          ex_vi: c.ex_vi,
          audio: c.audio,
          ex_audio: c.ex_audio
        });
      }
    }
    for (const mw of Store.get().myWords) {
      list.push({
        id: mw.id,
        kind: "custom",
        unitId: "custom",
        unitCode: "Ngoài quầy",
        en: mw.w,
        sub: "Từ tự thêm",
        vi: mw.vi,
        note: mw.note,
        trap: "",
        ex: "",
        ex_vi: "",
        audio: "",
        ex_audio: ""
      });
    }
    return list;
  }

  function getDueCards() {
    const st = Store.get();
    const cat = allCardsCatalog();
    const due = cat.filter((c) => Store.isDue(c.id));
    due.sort((a, b) => {
      const ra = st.srs[a.id] || {};
      const rb = st.srs[b.id] || {};
      if ((rb.lapses || 0) !== (ra.lapses || 0)) return (rb.lapses || 0) - (ra.lapses || 0);
      return String(ra.due || "").localeCompare(String(rb.due || ""));
    });
    return due;
  }

  function getMasteryStats() {
    const st = Store.get();
    const ids = Object.keys(st.srs);
    let due = 0, learning = 0, solid = 0;
    for (const id of ids) {
      const s = Store.cardStatus(id);
      if (s === "due") due += 1;
      else if (s === "solid") solid += 1;
      else if (s === "learning") learning += 1;
    }
    return { total: ids.length, due, learning, solid };
  }

  function getUnit(uid) {
    return DATA.units.find((u) => u.id === uid) || DATA.units[0];
  }

  function nextUnfinishedStep(unitId) {
    const s = Store.getUnitSteps(unitId);
    if (!s.vocab) return "vocab";
    if (!s.colloc) return "colloc";
    if (!s.listen) return "listen";
    if (!s.roleplay) return "roleplay";
    return "vocab";
  }

  function recommendedUnit() {
    const saved = getUnit(Store.get().activeUnit);
    if (!Store.isUnitDone(saved.id)) return saved;
    const next = DATA.units.find((u) => !Store.isUnitDone(u.id));
    return next || DATA.units[0];
  }

  function deterministicShuffle(arr, seedStr) {
    const out = arr.slice();
    let h = 2166136261;
    for (let i = 0; i < seedStr.length; i += 1) {
      h ^= seedStr.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    for (let i = out.length - 1; i > 0; i -= 1) {
      h = Math.imul(h ^ (h >>> 15), 2246822507);
      const j = (h >>> 0) % (i + 1);
      [out[i], out[j]] = [out[j], out[i]];
    }
    return out;
  }

  function stopDialogue() {
    if (dPlayer) {
      dPlayer.destroy();
      dPlayer = null;
    }
    session.dState = { time: 0, duration: 0, paused: true, index: -1, loopIndex: -1 };
  }

  function initUnitStep(unitId, step) {
    stopDialogue();
    AudioCtl.stopClip();
    const u = getUnit(unitId);
    Store.setActiveUnit(u.id);

    if (step === "vocab") {
      session.vocabQueue = u.vocab.map((v) => v.id);
      session.vocabFlipped = false;
      session.vocabTyped = "";
      session.vocabTypeResult = null;
      session.vocabHint = false;
    } else if (step === "colloc") {
      session.collocQueue = u.collocations.map((c) => c.id);
      session.collocFlipped = false;
      session.collocQuizIdx = 0;
      session.collocQuizPicked = null;
      session.collocQuizScore = 0;
    } else if (step === "listen") {
      session.dialogueIdx = 0;
      session.peekedLines = {};
      session.quizPicked = {};
      setupDialogueAudio(u.dialogues[0]);
    } else if (step === "roleplay") {
      session.roleIdx = 0;
      session.rolePicked = null;
      session.roleRevealed = false;
      session.roleQueue = u.roleplays.map((r) => r.id);
    }
  }

  function setupDialogueAudio(dialogue) {
    stopDialogue();
    if (!dialogue) return;
    dPlayer = AudioCtl.createDialogueController();
    const speed = Store.get().speed || 1;
    session.dState = { time: 0, duration: dialogue.duration || 0, paused: true, index: -1, loopIndex: -1 };
    dPlayer.load(dialogue.audio, dialogue.lines, speed, (st) => {
      const prevIdx = session.dState.index;
      const prevPaused = session.dState.paused;
      const prevLoop = session.dState.loopIndex;
      session.dState = {
        time: st.time,
        duration: st.duration || dialogue.duration || 0,
        paused: st.paused,
        index: st.index,
        loopIndex: st.loopIndex
      };
      updateDialogueDom(prevIdx !== st.index, prevPaused !== st.paused, prevLoop !== st.loopIndex);
    });
  }

  function updateDialogueDom(idxChanged, pausedChanged, loopChanged) {
    const fill = document.getElementById("d-seek-fill");
    const nowEl = document.getElementById("d-time-now");
    const durEl = document.getElementById("d-time-dur");
    const st = session.dState;
    if (fill && st.duration > 0) {
      fill.style.width = `${Math.min(100, (st.time / st.duration) * 100)}%`;
    }
    if (nowEl) nowEl.textContent = fmtTime(st.time);
    if (durEl && st.duration > 0) durEl.textContent = fmtTime(st.duration);

    if (pausedChanged) {
      const playBtn = document.getElementById("d-play-btn");
      if (playBtn) {
        playBtn.innerHTML = st.paused ? ICONS.play : ICONS.pause;
        playBtn.setAttribute("aria-label", st.paused ? "Phát" : "Tạm dừng");
      }
    }
    if (loopChanged) {
      const loopBtn = document.getElementById("d-loop-btn");
      if (loopBtn) loopBtn.classList.toggle("is-on", st.loopIndex >= 0);
    }
    if (idxChanged) {
      const box = document.getElementById("d-transcript");
      if (box) {
        box.querySelectorAll(".bubble-row").forEach((row) => {
          const i = Number(row.dataset.lineIdx);
          const on = i === st.index;
          row.classList.toggle("is-active", on);
          if (on && !st.paused) {
            const top = row.offsetTop - box.offsetTop;
            if (top < box.scrollTop + 40 || top + row.offsetHeight > box.scrollTop + box.clientHeight - 40) {
              box.scrollTo({ top: Math.max(0, top - 90), behavior: "smooth" });
            }
          }
        });
      }
    }
  }

  function buildMixedCollocQuiz() {
    const all = [];
    for (const u of DATA.units) {
      for (const c of u.collocations) {
        all.push({ ...c, unitCode: u.code });
      }
    }
    const shuffled = deterministicShuffle(all, `${Store.todayStr()}-${Math.floor(Date.now() / 60000)}`);
    session.mixQuizItems = shuffled.slice(0, 10);
    session.mixQuizIdx = 0;
    session.mixQuizPicked = null;
    session.mixQuizScore = 0;
  }

  function navigate(tab, unitId = null, step = null) {
    if (tab !== "unit") {
      stopDialogue();
      AudioCtl.stopClip();
    }
    route.tab = tab;
    if (tab === "unit") {
      route.unitId = unitId || Store.get().activeUnit || "u01";
      route.step = step || nextUnfinishedStep(route.unitId);
      initUnitStep(route.unitId, route.step);
    } else if (tab === "review") {
      if (session.reviewSub === "srs") {
        session.reviewQueue = getDueCards().map((c) => c.id);
        session.reviewFlipped = false;
        session.reviewExtra = false;
      } else if (session.reviewSub === "colloc" && !session.mixQuizItems.length) {
        buildMixedCollocQuiz();
      }
    }
    const hash = tab === "unit" ? `#unit/${route.unitId}/${route.step}` : `#${tab}`;
    if (window.location.hash !== hash) {
      history.replaceState(null, "", hash);
    }
    render();
    window.scrollTo({ top: 0, behavior: "instant" });
  }

  function parseHash() {
    const h = window.location.hash.replace(/^#/, "");
    if (!h || h === "today") return { tab: "today" };
    if (h === "shifts" || h === "review" || h === "lookup") return { tab: h };
    if (h.startsWith("unit/")) {
      const parts = h.split("/");
      const u = getUnit(parts[1]);
      const st = ["vocab", "colloc", "listen", "roleplay"].includes(parts[2]) ? parts[2] : nextUnfinishedStep(u.id);
      return { tab: "unit", unitId: u.id, step: st };
    }
    return { tab: "today" };
  }

  function highlightTerms(text, terms) {
    let html = esc(text);
    if (!terms || !terms.length) return html;
    const sorted = terms
      .map((t) => t.replace(/\.\.\./g, "").trim())
      .filter((t) => t.length >= 3)
      .sort((a, b) => b.length - a.length);
    if (!sorted.length) return html;
    const escaped = sorted.map((t) => t.replace(/[.*+?^${}()|[\]\\]/g, "\\$&").replace(/\s+/g, "\\s+"));
    const re = new RegExp(`\\b(${escaped.join("|")})\\b`, "gi");
    return html.replace(re, "<mark>$1</mark>");
  }

  function renderAudioBtn(url, text, label = "Nghe phát âm") {
    const playing = url && playingClipUrl === url;
    return `<button class="btn-icon ${playing ? "is-playing" : ""}" data-play="${esc(url)}" data-say="${esc(text)}" aria-label="${esc(label)}" title="${esc(label)}">${ICONS.vol}</button>`;
  }

  /* ==================== VIEWS ==================== */

  function renderToday() {
    const cur = recommendedUnit();
    const steps = Store.getUnitSteps(cur.id);
    const nextStep = nextUnfinishedStep(cur.id);
    const stepLabels = {
      vocab: "Từ vựng",
      colloc: "Collocation",
      listen: "Bài nghe",
      roleplay: "Phản xạ quầy"
    };
    const doneUnits = DATA.units.filter((u) => Store.isUnitDone(u.id)).length;
    const mastery = getMasteryStats();
    const streak = Store.getStreak();
    const anyStarted = steps.vocab || steps.colloc || steps.listen || steps.roleplay;

    return `
      <div class="page-head">
        <div>
          <h1 class="page-title">Ca học hôm nay</h1>
          <p class="page-sub">Mỗi ngày 15 phút đi trọn vòng Từ vựng, Collocation, Nghe và Phản xạ quầy.</p>
        </div>
        ${streak > 0 ? `<span class="pill pill-ok">Học liên tiếp ${streak} ngày</span>` : ""}
      </div>

      <div class="kpi-grid">
        <button class="kpi-card" data-nav="review">
          <div class="kpi-num ${mastery.due > 0 ? "is-warn" : "is-ok"}">${mastery.due}</div>
          <div class="kpi-label">Thẻ cần ôn hôm nay</div>
          <div class="kpi-note">${mastery.due > 0 ? "Bấm để ôn ngay" : "Đã sạch thẻ hôm nay"}</div>
        </button>
        <button class="kpi-card" data-nav="shifts">
          <div class="kpi-num is-accent">${doneUnits}/${DATA.units.length}</div>
          <div class="kpi-label">Ca trực hoàn thành</div>
          <div class="progress-bar" style="margin-top:6px"><i style="width:${(doneUnits / DATA.units.length) * 100}%"></i></div>
        </button>
        <button class="kpi-card" data-nav="review">
          <div class="kpi-num">${mastery.total}</div>
          <div class="kpi-label">Từ và cụm đã chạm</div>
          <div class="kpi-note">${mastery.solid} thẻ đã vững</div>
        </button>
      </div>

      <div class="card hero-shift">
        <div>
          <div class="row wrap">
            <span class="pill pill-accent">${esc(cur.code)}</span>
            <span class="pill">${esc(cur.level)}</span>
            <span class="pill">${cur.estimated_min} phút</span>
          </div>
          <h2 class="hero-title">${esc(cur.title)}</h2>
          <p class="hero-goal">${esc(cur.goal)}</p>
          <div class="hero-tip"><strong>Mẹo đứng quầy:</strong> ${esc(cur.tip)}</div>
          <div class="row wrap" style="margin-top:14px">
            <button class="btn btn-primary btn-lg" data-open-unit="${esc(cur.id)}" data-open-step="${esc(nextStep)}">
              ${anyStarted ? `Học tiếp: ${stepLabels[nextStep]}` : `Bắt đầu ${cur.code}`}
            </button>
            <button class="btn btn-lg" data-nav="shifts">Xem cả 8 ca</button>
          </div>
        </div>
        <div class="hero-steps">
          ${[
            ["vocab", "1", "Từ vựng", `${cur.vocab.length} từ`],
            ["colloc", "2", "Collocation", `${cur.collocations.length} cụm`],
            ["listen", "3", "Bài nghe", `${cur.dialogues.length} hội thoại`],
            ["roleplay", "4", "Phản xạ quầy", `${cur.roleplays.length} tình huống`]
          ].map(([k, n, title, count]) => {
            const done = !!steps[k];
            const isNext = !done && k === nextStep;
            return `
              <button class="step-tile ${done ? "is-done" : ""} ${isNext ? "is-next" : ""}" data-open-unit="${esc(cur.id)}" data-open-step="${k}">
                <span class="step-dot">${done ? ICONS.check : n}</span>
                <span>
                  <div>${title}</div>
                  <div style="font-size:11.5px;font-weight:500;opacity:0.8">${count}</div>
                </span>
              </button>
            `;
          }).join("")}
        </div>
      </div>

      <div class="two-col">
        <button class="action-card" data-open-review-colloc="1">
          <div>
            <div class="action-card-title">Luyện điền Collocation trộn</div>
            <div class="action-card-sub">10 câu chọn động từ và giới từ hay nhầm nhất ở quầy lễ tân.</div>
          </div>
          <span class="btn btn-sm">Luyện 3 phút</span>
        </button>
        <button class="action-card" data-open-nato="1">
          <div>
            <div class="action-card-title">Tra câu tại quầy và bảng NATO</div>
            <div class="action-card-sub">Gõ tiếng Việt ra ngay câu lịch sự có loa và công cụ đánh vần tên khách.</div>
          </div>
          <span class="btn btn-sm">Mở tra cứu</span>
        </button>
      </div>
    `;
  }

  function renderShifts() {
    const activeId = recommendedUnit().id;
    return `
      <div class="page-head">
        <div>
          <h1 class="page-title">Lộ trình 8 ca trực lễ tân</h1>
          <p class="page-sub">Đi đúng theo vòng đời của khách từ lúc đặt phòng tới lúc tiễn ra sân bay.</p>
        </div>
      </div>

      <div class="shift-grid">
        ${DATA.units.map((u) => {
          const st = Store.getUnitSteps(u.id);
          const done = Store.isUnitDone(u.id);
          const isCur = !done && u.id === activeId;
          return `
            <div class="shift-card ${done ? "is-done" : ""} ${isCur ? "is-current" : ""}">
              <div class="shift-card-head">
                <div>
                  <div class="row wrap">
                    <span class="pill ${done ? "pill-ok" : isCur ? "pill-accent" : ""}">${esc(u.code)}</span>
                    <span class="pill">${esc(u.level)}</span>
                    ${done ? `<span class="pill pill-ok">Đã xong</span>` : ""}
                  </div>
                  <h2 class="shift-card-title">${esc(u.title)}</h2>
                  <div class="shift-card-en">${esc(u.subtitle)}</div>
                </div>
                <button class="btn ${isCur ? "btn-primary" : ""} btn-sm" data-open-unit="${esc(u.id)}" data-open-step="${nextUnfinishedStep(u.id)}">
                  ${done ? "Ôn lại" : "Vào học"}
                </button>
              </div>
              <p class="shift-card-goal">${esc(u.goal)}</p>
              <div class="shift-step-row">
                <button class="mini-step ${st.vocab ? "is-done" : ""}" data-open-unit="${esc(u.id)}" data-open-step="vocab">Từ ${u.vocab.length}</button>
                <button class="mini-step ${st.colloc ? "is-done" : ""}" data-open-unit="${esc(u.id)}" data-open-step="colloc">Cụm ${u.collocations.length}</button>
                <button class="mini-step ${st.listen ? "is-done" : ""}" data-open-unit="${esc(u.id)}" data-open-step="listen">Nghe ${u.dialogues.length}</button>
                <button class="mini-step ${st.roleplay ? "is-done" : ""}" data-open-unit="${esc(u.id)}" data-open-step="roleplay">Quầy ${u.roleplays.length}</button>
              </div>
            </div>
          `;
        }).join("")}
      </div>
    `;
  }

  function renderUnitHeader(u) {
    const st = Store.getUnitSteps(u.id);
    const tabs = [
      ["vocab", "1. Từ vựng", st.vocab],
      ["colloc", "2. Collocation", st.colloc],
      ["listen", "3. Bài nghe", st.listen],
      ["roleplay", "4. Phản xạ quầy", st.roleplay]
    ];
    return `
      <div class="unit-top">
        <div class="row-between wrap">
          <div class="row">
            <button class="btn-icon" data-nav="shifts" aria-label="Về 8 ca trực">${ICONS.back}</button>
            <div>
              <div class="row wrap" style="gap:6px">
                <span class="pill pill-accent">${esc(u.code)}</span>
                <span class="pill">${esc(u.level)}</span>
              </div>
              <h1 class="page-title" style="margin-top:4px">${esc(u.title)}</h1>
            </div>
          </div>
          <div class="page-sub unit-tip-desk" style="max-width:440px">${esc(u.tip)}</div>
        </div>
        <div class="stepper">
          ${tabs.map(([key, label, done]) => `
            <button class="step-tab ${route.step === key ? "is-active" : ""} ${done ? "is-done" : ""}" data-unit-step="${key}">
              ${done ? ICONS.check : ""} ${label}
            </button>
          `).join("")}
        </div>
      </div>
    `;
  }

  function renderVocabStep(u) {
    const q = session.vocabQueue;
    const curItem = q.length ? u.vocab.find((v) => v.id === q[0]) : null;
    const masked = session.vocabMode === "type";

    let leftHtml = "";
    if (!curItem) {
      leftHtml = `
        <div class="done-box">
          <div class="done-title">Xong phần từ vựng ${esc(u.code)}</div>
          <div class="done-sub">Toàn bộ ${u.vocab.length} từ đã được ghi vào lịch ôn lặp lại. Bước tiếp theo là ghép cụm Collocation để bật ra nguyên câu chuẩn quầy.</div>
          <div class="row wrap" style="justify-content:center;margin-top:6px">
            <button class="btn btn-primary btn-lg" data-unit-step="colloc">Sang Bước 2: Collocation</button>
            <button class="btn btn-lg" data-vocab-restart="1">Ôn lại từ đầu</button>
          </div>
        </div>
      `;
    } else if (session.vocabMode === "cards") {
      leftHtml = `
        <div class="flashcard-stage" data-vocab-flip="1">
          <div class="row" style="justify-content:center">
            <span class="pill">${esc(curItem.pos)}</span>
            ${renderAudioBtn(curItem.audio, curItem.w, "Nghe từ này")}
          </div>
          <div class="fc-word">${esc(curItem.w)}</div>
          <div class="fc-meta">${esc(curItem.ipa)}</div>
          ${session.vocabFlipped ? `
            <div class="fc-answer">
              <div class="fc-vi">${esc(curItem.vi)}</div>
              <div class="fc-note">${esc(curItem.note)}</div>
              <div class="fc-ex">
                ${renderAudioBtn(curItem.ex_audio, curItem.ex, "Nghe câu ví dụ")}
                <div>
                  <div class="fc-ex-en">${esc(curItem.ex)}</div>
                  <div class="fc-ex-vi">${esc(curItem.ex_vi)}</div>
                </div>
              </div>
            </div>
          ` : `<div style="margin-top:16px;font-size:13.5px;color:var(--sub)">Bấm vào thẻ để lật xem nghĩa và câu dùng tại quầy</div>`}
        </div>
        ${session.vocabFlipped ? `
          <div class="grade-row">
            <button class="grade-btn btn-err-soft" data-vocab-grade="0">Chưa nhớ</button>
            <button class="grade-btn btn-ok" data-vocab-grade="1">Đã nhớ</button>
          </div>
        ` : `
          <button class="btn btn-primary btn-lg" style="width:100%" data-vocab-flip="1">Lật xem nghĩa</button>
        `}
        <div class="kbd-hint">Phím tắt máy tính: Space lật thẻ · phím 1 Chưa nhớ · phím 2 Đã nhớ · phím R nghe lại</div>
      `;
    } else {
      const res = session.vocabTypeResult;
      const hintText = session.vocabHint
        ? curItem.w.split(" ").map((p) => p[0] + "_".repeat(Math.max(1, p.length - 1))).join(" ")
        : "";
      leftHtml = `
        <div class="flashcard-stage" style="cursor:default">
          <span class="pill">${esc(curItem.pos)}</span>
          <div class="fc-vi" style="font-size:22px">${esc(curItem.vi)}</div>
          <div class="fc-note" style="width:100%">${esc(curItem.note)}</div>
          ${hintText ? `<div class="pill pill-accent">Gợi ý: ${esc(hintText)}</div>` : ""}
          <form id="vocab-type-form" style="width:100%;display:flex;gap:8px;margin-top:6px">
            <input class="type-input" id="vocab-type-input" autocomplete="off" autocapitalize="off" spellcheck="false"
              placeholder="Gõ từ tiếng Anh..." value="${esc(session.vocabTyped)}" ${res ? "disabled" : ""}>
            ${res ? "" : `<button class="btn btn-primary" type="submit">Kiểm tra</button>`}
          </form>
          ${res ? `
            <div class="fc-answer">
              <div class="row-between wrap">
                <span class="pill ${res.ok ? "pill-ok" : "pill-err"}">${res.ok ? "Chính xác" : "Chưa khớp"}</span>
                <div class="row">
                  <strong>${esc(curItem.w)}</strong>
                  <span style="color:var(--sub);font-size:13px">${esc(curItem.ipa)}</span>
                  ${renderAudioBtn(curItem.audio, curItem.w)}
                </div>
              </div>
              <div class="fc-ex">
                ${renderAudioBtn(curItem.ex_audio, curItem.ex)}
                <div>
                  <div class="fc-ex-en">${esc(curItem.ex)}</div>
                  <div class="fc-ex-vi">${esc(curItem.ex_vi)}</div>
                </div>
              </div>
            </div>
          ` : `
            <div class="row wrap" style="justify-content:center;margin-top:4px">
              <button class="btn btn-sm" type="button" data-vocab-hint="1">Gợi ý chữ đầu</button>
              <button class="btn btn-sm" type="button" data-play="${esc(curItem.audio)}" data-say="${esc(curItem.w)}">Nghe phát âm gợi ý</button>
            </div>
          `}
        </div>
        ${res ? `<button class="btn btn-primary btn-lg" style="width:100%" data-vocab-type-next="1">Từ tiếp theo</button>` : ""}
      `;
    }

    return `
      <div class="study-split">
        <div class="flashcard-panel">
          <div class="row-between wrap">
            <div class="seg">
              <button class="seg-btn ${session.vocabMode === "cards" ? "is-active" : ""}" data-vocab-mode="cards">Lật thẻ</button>
              <button class="seg-btn ${session.vocabMode === "type" ? "is-active" : ""}" data-vocab-mode="type">Gõ từ</button>
            </div>
            <span class="pill pill-accent">Còn ${q.length}</span>
          </div>
          ${leftHtml}
        </div>

        <div class="ref-panel ${masked ? "is-masked" : ""}">
          <div class="row-between">
            <div class="section-title" style="margin:0">Danh sách ${u.vocab.length} từ</div>
            ${masked ? `<span class="pill">Rê chuột để hé xem</span>` : `<span class="pill">Bấm dòng để nghe</span>`}
          </div>
          <div class="ref-list">
            ${u.vocab.map((v) => {
              const st = Store.cardStatus(v.id);
              return `
                <button class="ref-row" data-play="${esc(v.audio)}" data-say="${esc(v.w)}">
                  <span class="ref-status is-${st}" title="${st}"></span>
                  <div class="ref-main">
                    <div class="ref-en">${esc(v.w)} <span style="font-weight:400;color:var(--sub);font-size:12.5px">${esc(v.ipa)}</span></div>
                    <div class="ref-vi">${esc(v.vi)}</div>
                  </div>
                  <span class="btn-icon ${playingClipUrl === v.audio ? "is-playing" : ""}" aria-hidden="true">${ICONS.vol}</span>
                </button>
              `;
            }).join("")}
          </div>
        </div>
      </div>
    `;
  }

  function renderCollocStep(u) {
    let leftHtml = "";
    let counterLabel = "";

    if (session.collocMode === "cards") {
      const q = session.collocQueue;
      counterLabel = `Còn ${q.length}`;
      const cur = q.length ? u.collocations.find((c) => c.id === q[0]) : null;
      if (!cur) {
        leftHtml = `
          <div class="done-box">
            <div class="done-title">Xong thẻ Collocation ${esc(u.code)}</div>
            <div class="done-sub">Bạn nên làm nhanh bài "Điền từ vào cụm" ngay bên cạnh để khóa chặt động từ và giới từ hay nhầm trước khi nghe hội thoại.</div>
            <div class="row wrap" style="justify-content:center;margin-top:6px">
              <button class="btn btn-primary btn-lg" data-colloc-mode="quiz">Làm bài điền cụm ngay</button>
              <button class="btn btn-lg" data-unit-step="listen">Sang Bước 3: Bài nghe</button>
            </div>
          </div>
        `;
      } else {
        leftHtml = `
          <div class="flashcard-stage" data-colloc-flip="1">
            <div class="row" style="justify-content:center">
              <span class="pill">${esc(cur.pattern)}</span>
              ${renderAudioBtn(cur.audio, cur.phrase, "Nghe cụm từ")}
            </div>
            <div class="fc-word" style="font-size:26px">${esc(cur.phrase)}</div>
            ${session.collocFlipped ? `
              <div class="fc-answer">
                <div class="fc-vi">${esc(cur.vi)}</div>
                <div class="fc-trap"><strong>Tránh nhầm:</strong> ${esc(cur.avoid)}</div>
                <div class="fc-ex">
                  ${renderAudioBtn(cur.ex_audio, cur.ex, "Nghe câu ví dụ")}
                  <div>
                    <div class="fc-ex-en">${esc(cur.ex)}</div>
                    <div class="fc-ex-vi">${esc(cur.ex_vi)}</div>
                  </div>
                </div>
              </div>
            ` : `<div style="margin-top:16px;font-size:13.5px;color:var(--sub)">Bấm vào thẻ để xem nghĩa, bẫy dịch thô và câu mẫu</div>`}
          </div>
          ${session.collocFlipped ? `
            <div class="grade-row">
              <button class="grade-btn btn-err-soft" data-colloc-grade="0">Chưa nhớ</button>
              <button class="grade-btn btn-ok" data-colloc-grade="1">Đã nhớ</button>
            </div>
          ` : `
            <button class="btn btn-primary btn-lg" style="width:100%" data-colloc-flip="1">Lật xem nghĩa</button>
          `}
        `;
      }
    } else {
      const items = u.collocations;
      const idx = session.collocQuizIdx;
      counterLabel = `${Math.min(idx + 1, items.length)}/${items.length}`;
      if (idx >= items.length) {
        leftHtml = `
          <div class="done-box">
            <div class="done-title">Hoàn thành bài điền cụm: ${session.collocQuizScore}/${items.length}</div>
            <div class="done-sub">Bước Collocation của ${esc(u.code)} đã xong. Giờ vào nghe 2 hội thoại thật để bắt những cụm này trong ngữ cảnh.</div>
            <div class="row wrap" style="justify-content:center;margin-top:6px">
              <button class="btn btn-primary btn-lg" data-unit-step="listen">Sang Bước 3: Bài nghe</button>
              <button class="btn btn-lg" data-colloc-quiz-restart="1">Làm lại bài điền</button>
            </div>
          </div>
        `;
      } else {
        const cur = items[idx];
        const picked = session.collocQuizPicked;
        const opts = deterministicShuffle(cur.options, cur.id);
        const blankDisplay = picked ? cur.answer : "______";
        const blankCls = picked ? (picked === cur.answer ? "is-ok" : "is-err") : "";
        const sentenceHtml = esc(cur.gap_sentence).replace("___", `<span class="cloze-blank ${blankCls}">${esc(blankDisplay)}</span>`);
        leftHtml = `
          <div class="flashcard-stage" style="cursor:default;align-items:stretch">
            <div class="row-between wrap">
              <span class="pill">${esc(cur.pattern)}</span>
              <span class="pill pill-accent">Nghĩa: ${esc(cur.vi)}</span>
            </div>
            <div class="cloze-sentence" style="margin:10px 0 6px">${sentenceHtml}</div>
            <div class="option-grid">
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
              <div class="fc-answer">
                <div class="fc-trap"><strong>Lưu ý:</strong> ${esc(cur.avoid)}</div>
                <div class="fc-ex">
                  ${renderAudioBtn(cur.ex_audio, cur.ex)}
                  <div>
                    <div class="fc-ex-en">${esc(cur.ex)}</div>
                    <div class="fc-ex-vi">${esc(cur.ex_vi)}</div>
                  </div>
                </div>
              </div>
            ` : ""}
          </div>
          ${picked ? `<button class="btn btn-primary btn-lg" style="width:100%" data-colloc-quiz-next="1">${idx + 1 < items.length ? "Câu tiếp theo" : "Xem kết quả"}</button>` : ""}
        `;
      }
    }

    return `
      <div class="study-split">
        <div class="flashcard-panel">
          <div class="row-between wrap">
            <div class="seg">
              <button class="seg-btn ${session.collocMode === "cards" ? "is-active" : ""}" data-colloc-mode="cards">Lật thẻ cụm</button>
              <button class="seg-btn ${session.collocMode === "quiz" ? "is-active" : ""}" data-colloc-mode="quiz">Điền từ vào cụm</button>
            </div>
            <span class="pill pill-accent">${counterLabel}</span>
          </div>
          ${leftHtml}
        </div>

        <div class="ref-panel ${session.collocMode === "quiz" ? "is-masked" : ""}">
          <div class="row-between">
            <div class="section-title" style="margin:0">${u.collocations.length} cụm đi kèm</div>
            <span class="pill">${session.collocMode === "quiz" ? "Đang ẩn đáp án" : "Bấm dòng để nghe"}</span>
          </div>
          <div class="ref-list">
            ${u.collocations.map((c) => {
              const st = Store.cardStatus(c.id);
              return `
                <button class="ref-row" data-play="${esc(c.audio)}" data-say="${esc(c.phrase)}">
                  <span class="ref-status is-${st}"></span>
                  <div class="ref-main">
                    <div class="ref-en">${esc(c.phrase)}</div>
                    <div class="ref-vi">${esc(c.vi)}</div>
                  </div>
                  <span class="btn-icon ${playingClipUrl === c.audio ? "is-playing" : ""}" aria-hidden="true">${ICONS.vol}</span>
                </button>
              `;
            }).join("")}
          </div>
        </div>
      </div>
    `;
  }

  function renderListenStep(u) {
    const d = u.dialogues[session.dialogueIdx] || u.dialogues[0];
    const st = Store.get();
    const speed = st.speed || 1;
    const ds = session.dState;
    const pickedMap = session.quizPicked[d.id] || {};
    const allAnswered = d.quiz.every((_, i) => pickedMap[i] !== undefined);
    const score = d.quiz.reduce((acc, q, i) => acc + (pickedMap[i] === q.ans ? 1 : 0), 0);

    return `
      <div class="row-between wrap">
        <div class="seg">
          ${u.dialogues.map((dlg, idx) => {
            const done = !!st.dialogDone[dlg.id];
            return `
              <button class="seg-btn ${idx === session.dialogueIdx ? "is-active" : ""}" data-dialogue-idx="${idx}">
                ${done ? ICONS.check : ""} Bài ${idx + 1}: ${esc(dlg.tag)}
              </button>
            `;
          }).join("")}
        </div>
        <span class="pill">${esc(d.accent_note)}</span>
      </div>

      <div class="listen-split">
        <div class="player-card">
          <div>
            <h2 class="section-title" style="margin:0">${esc(d.title)}</h2>
            <p class="page-sub" style="margin-top:4px">${esc(d.context)}</p>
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
            <button class="btn-icon ${ds.loopIndex >= 0 ? "is-on" : ""}" id="d-loop-btn" data-d-loop="1" title="Lặp lại câu đang nghe" aria-label="Lặp lại câu đang nghe">${ICONS.repeat}</button>
            <button class="btn-icon" data-d-jump="-1" title="Câu trước" aria-label="Câu trước">${ICONS.prev}</button>
            <button class="btn-icon is-main" id="d-play-btn" data-d-toggle="1" aria-label="${ds.paused ? "Phát" : "Tạm dừng"}">${ds.paused ? ICONS.play : ICONS.pause}</button>
            <button class="btn-icon" data-d-jump="1" title="Câu sau" aria-label="Câu sau">${ICONS.next}</button>
            <button class="speed-btn" data-d-speed="1" title="Đổi tốc độ đọc">${String(speed).replace(".", ",")}x</button>
          </div>

          <div>
            <div class="sidebar-section" style="padding:0 0 6px">Từ và cụm xuất hiện trong bài (bấm để nhảy tới câu)</div>
            <div class="chip-wrap">
              ${d.focus_terms.map((t) => `<button class="term-chip" data-d-term="${esc(t)}">${esc(t)}</button>`).join("")}
            </div>
          </div>
        </div>

        <div class="transcript-card">
          <div class="row-between wrap">
            <div class="section-title" style="margin:0">Lời thoại (bấm từng câu để nghe lại)</div>
            <div class="row" style="gap:6px">
              <button class="btn btn-sm ${session.hideLines ? "btn-primary" : ""}" data-d-hide="1">${session.hideLines ? "Hiện lời thoại" : "Ẩn lời luyện nghe"}</button>
              <button class="btn btn-sm ${session.showVi ? "btn-primary" : ""}" data-d-vi="1">${session.showVi ? "Ẩn dịch Việt" : "Hiện dịch Việt"}</button>
            </div>
          </div>

          <div class="transcript-box ${session.hideLines ? "is-hide-lines" : ""}" id="d-transcript">
            ${d.lines.map((ln, idx) => {
              const isR = ln.sp === "R";
              const peek = !!session.peekedLines[`${d.id}-${idx}`];
              return `
                <div class="bubble-row is-${ln.sp} ${ds.index === idx ? "is-active" : ""} ${peek ? "is-peek" : ""}" data-line-idx="${idx}">
                  <div class="bubble-sp">${isR ? "Lễ tân" : "Khách"} · ${fmtTime(ln.s)}</div>
                  <div class="bubble">
                    <div class="bubble-en">${highlightTerms(ln.en, d.focus_terms)}</div>
                    ${session.showVi && (!session.hideLines || peek) ? `<div class="bubble-vi">${esc(ln.vi)}</div>` : ""}
                  </div>
                </div>
              `;
            }).join("")}
          </div>

          <div style="padding-top:8px">
            <div class="row-between">
              <div class="section-title" style="margin:0">Kiểm tra nghe hiểu</div>
              ${allAnswered ? `<span class="pill pill-ok">Đạt ${score}/${d.quiz.length}</span>` : `<span class="pill">${d.quiz.length} câu</span>`}
            </div>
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
                        <button class="btn btn-sm" data-d-evidence="${q.line_idx}">Nghe câu bằng chứng</button>
                      </div>
                    ` : ""}
                  </div>
                `;
              }).join("")}
            </div>
            ${allAnswered ? `
              <div class="row wrap" style="margin-top:12px">
                ${session.dialogueIdx + 1 < u.dialogues.length
                  ? `<button class="btn btn-primary" data-dialogue-idx="${session.dialogueIdx + 1}">Sang Bài nghe 2 (Thực chiến B1)</button>`
                  : `<button class="btn btn-primary" data-unit-step="roleplay">Sang Bước 4: Phản xạ quầy</button>`
                }
              </div>
            ` : ""}
          </div>
        </div>
      </div>
    `;
  }

  function renderRoleplayStep(u) {
    const items = u.roleplays;
    const isSelf = session.roleMode === "self";
    const activeId = isSelf ? session.roleQueue[0] : (items[session.roleIdx] ? items[session.roleIdx].id : null);
    const cur = activeId ? items.find((r) => r.id === activeId) : null;
    const nextUnit = DATA.units.find((x) => x.number === u.number + 1);

    if (!cur) {
      return `
        <div class="done-box">
          <div class="done-title">Hoàn thành trọn vẹn ${esc(u.code)}: ${esc(u.title)}</div>
          <div class="done-sub">Bạn đã đi qua đủ 4 bước Từ vựng, Collocation, Bài nghe và Phản xạ đứng quầy.</div>
          <div class="row wrap" style="justify-content:center;margin-top:8px">
            ${nextUnit
              ? `<button class="btn btn-primary btn-lg" data-open-unit="${esc(nextUnit.id)}" data-open-step="vocab">Mở ${esc(nextUnit.code)}: ${esc(nextUnit.title)}</button>`
              : `<button class="btn btn-primary btn-lg" data-nav="review">Vào Ôn tập tổng hợp</button>`
            }
            <button class="btn btn-lg" data-role-restart="1">Luyện lại tình huống</button>
          </div>
        </div>
      `;
    }

    const choices = deterministicShuffle(cur.choices, cur.id);
    const picked = session.rolePicked;
    const counter = isSelf ? `Còn ${session.roleQueue.length} tình huống` : `Tình huống ${session.roleIdx + 1}/${items.length}`;

    return `
      <div class="card roleplay-wrap">
        <div class="row-between wrap">
          <div class="seg">
            <button class="seg-btn ${!isSelf ? "is-active" : ""}" data-role-mode="choice">Chọn câu chuẩn</button>
            <button class="seg-btn ${isSelf ? "is-active" : ""}" data-role-mode="self">Tự nói phản xạ</button>
          </div>
          <span class="pill pill-accent">${counter}</span>
        </div>

        <div>
          <span class="pill">Tình huống thực tế</span>
          <div style="font-size:15.5px;font-weight:700;margin-top:6px">${esc(cur.situation)}</div>
        </div>

        <div class="guest-box">
          <div class="row-between wrap">
            <div class="row">
              ${renderAudioBtn(cur.guest_audio, cur.guest_en, "Nghe khách nói")}
              <strong style="font-size:13.5px">Khách nói với bạn:</strong>
            </div>
            <button class="btn btn-sm" data-role-hide-guest="1">${session.roleHideGuest ? "Hiện lời khách" : "Ẩn lời để tự nghe"}</button>
          </div>
          <div class="guest-quote ${session.roleHideGuest ? "is-blur" : ""}">${esc(cur.guest_en)}</div>
          ${session.roleHideGuest ? "" : `<div style="font-size:13.5px;color:var(--sub)">${esc(cur.guest_vi)}</div>`}
        </div>

        ${!isSelf ? `
          <div class="choice-stack">
            ${choices.map((ch, idx) => {
              let cls = "";
              if (picked !== null) {
                if (ch.ok) cls = "is-ok";
                else if (idx === picked) cls = "is-err";
              }
              return `
                <button class="role-choice ${cls}" data-role-pick="${idx}" ${picked !== null ? "disabled" : ""}>
                  <div>${esc(ch.en)}</div>
                  ${picked !== null ? `<span class="role-choice-why">${esc(ch.why)}</span>` : ""}
                </button>
              `;
            }).join("")}
          </div>
          ${picked !== null ? `
            <div class="compare-grid">
              <div class="compare-box is-avoid">
                <span class="compare-label">Tránh nói (dễ nghe cộc)</span>
                <div style="font-weight:600">${esc(cur.avoid_en)}</div>
                <div style="font-size:13px;color:var(--sub)">${esc(cur.avoid_why)}</div>
              </div>
              <div class="compare-box is-model">
                <div class="row-between">
                  <span class="compare-label">Câu mẫu lễ tân chuẩn</span>
                  ${renderAudioBtn(cur.model_audio, cur.model_en, "Nghe câu mẫu chuẩn")}
                </div>
                <div style="font-weight:600">${esc(cur.model_en)}</div>
                <div style="font-size:13px;color:var(--sub)">${esc(cur.model_vi)}</div>
              </div>
            </div>
            <button class="btn btn-primary btn-lg" style="width:100%" data-role-next="1">
              ${session.roleIdx + 1 < items.length ? "Sang tình huống tiếp theo" : "Hoàn thành phần Phản xạ"}
            </button>
          ` : ""}
        ` : `
          ${!session.roleRevealed ? `
            <div class="card-raised" style="text-align:center;padding:22px">
              <div style="font-weight:600">Hãy thử tự nói thành tiếng câu trả lời của bạn trước, sau đó bấm đối chiếu mẫu chuẩn.</div>
              <button class="btn btn-primary btn-lg" style="margin-top:14px" data-role-reveal="1">Xem và nghe câu mẫu chuẩn</button>
            </div>
          ` : `
            <div class="compare-grid">
              <div class="compare-box is-avoid">
                <span class="compare-label">Tránh dịch sát kiểu này</span>
                <div style="font-weight:600">${esc(cur.avoid_en)}</div>
                <div style="font-size:13px;color:var(--sub)">${esc(cur.avoid_why)}</div>
              </div>
              <div class="compare-box is-model">
                <div class="row-between">
                  <span class="compare-label">Câu mẫu lễ tân chuẩn</span>
                  ${renderAudioBtn(cur.model_audio, cur.model_en, "Nghe câu mẫu chuẩn")}
                </div>
                <div style="font-weight:600">${esc(cur.model_en)}</div>
                <div style="font-size:13px;color:var(--sub)">${esc(cur.model_vi)}</div>
              </div>
            </div>
            <div class="grade-row">
              <button class="grade-btn btn-err-soft" data-role-self="0">Còn khựng, lặp lại</button>
              <button class="grade-btn btn-ok" data-role-self="1">Bật ra tự tin</button>
            </div>
          `}
        `}
      </div>
    `;
  }

  function renderUnit() {
    const u = getUnit(route.unitId);
    let body = "";
    if (route.step === "vocab") body = renderVocabStep(u);
    else if (route.step === "colloc") body = renderCollocStep(u);
    else if (route.step === "listen") body = renderListenStep(u);
    else body = renderRoleplayStep(u);

    return `${renderUnitHeader(u)}${body}`;
  }

  function renderReview() {
    const mastery = getMasteryStats();
    const cat = allCardsCatalog();
    const byId = Object.fromEntries(cat.map((x) => [x.id, x]));
    let body = "";

    if (session.reviewSub === "srs") {
      const cur = session.reviewQueue.length ? byId[session.reviewQueue[0]] : null;
      body = `
        <div class="kpi-grid">
          <div class="kpi-card">
            <div class="kpi-num is-warn">${mastery.due}</div>
            <div class="kpi-label">Cần ôn hôm nay</div>
          </div>
          <div class="kpi-card">
            <div class="kpi-num is-accent">${mastery.learning}</div>
            <div class="kpi-label">Đang nhớ (1-6 ngày)</div>
          </div>
          <div class="kpi-card">
            <div class="kpi-num is-ok">${mastery.solid}</div>
            <div class="kpi-label">Vững (từ 7 ngày)</div>
          </div>
        </div>

        ${cur ? `
          <div class="flashcard-panel">
            <div class="row-between">
              <div class="row">
                <span class="pill pill-accent">${esc(cur.unitCode)}</span>
                <span class="pill">${cur.kind === "colloc" ? "Collocation" : cur.kind === "custom" ? "Từ ngoài quầy" : "Từ vựng"}</span>
              </div>
              <span class="pill pill-warn">Còn ${session.reviewQueue.length}</span>
            </div>
            <div class="flashcard-stage" data-review-flip="1">
              <div class="row" style="justify-content:center">
                ${renderAudioBtn(cur.audio, cur.en, "Nghe phát âm")}
              </div>
              <div class="fc-word">${esc(cur.en)}</div>
              <div class="fc-meta">${esc(cur.sub)}</div>
              ${session.reviewFlipped ? `
                <div class="fc-answer">
                  <div class="fc-vi">${esc(cur.vi)}</div>
                  ${cur.trap ? `<div class="fc-trap"><strong>Tránh nhầm:</strong> ${esc(cur.trap)}</div>` : ""}
                  ${cur.note ? `<div class="fc-note">${esc(cur.note)}</div>` : ""}
                  ${cur.ex ? `
                    <div class="fc-ex">
                      ${renderAudioBtn(cur.ex_audio, cur.ex)}
                      <div>
                        <div class="fc-ex-en">${esc(cur.ex)}</div>
                        <div class="fc-ex-vi">${esc(cur.ex_vi)}</div>
                      </div>
                    </div>
                  ` : ""}
                </div>
              ` : `<div style="margin-top:16px;font-size:13.5px;color:var(--sub)">Bấm vào thẻ để lật kiểm tra</div>`}
            </div>
            ${session.reviewFlipped ? `
              <div class="grade-row">
                <button class="grade-btn btn-err-soft" data-review-grade="0">Chưa nhớ</button>
                <button class="grade-btn btn-ok" data-review-grade="1">Đã nhớ</button>
              </div>
            ` : `<button class="btn btn-primary btn-lg" style="width:100%" data-review-flip="1">Lật xem nghĩa</button>`}
          </div>
        ` : `
          <div class="done-box">
            <div class="done-title">${mastery.total ? "Hôm nay không còn thẻ nào đến hạn" : "Chưa có thẻ trong lịch ôn"}</div>
            <div class="done-sub">${mastery.total
              ? "Các từ và collocation bạn đã học đều đang trong chu kỳ nhớ. Bạn có thể học tiếp ca mới hoặc rút nhanh 10 thẻ ôn thêm."
              : "Hãy học bước Từ vựng hoặc Collocation của Ca 01 để thẻ tự động đi vào lịch ôn nhắc lại."}</div>
            <div class="row wrap" style="justify-content:center;margin-top:8px">
              <button class="btn btn-primary" data-open-unit="${esc(recommendedUnit().id)}" data-open-step="${nextUnfinishedStep(recommendedUnit().id)}">Học ca tiếp theo</button>
              ${mastery.total ? `<button class="btn" data-review-extra="1">Ôn thêm 10 thẻ ngẫu nhiên</button>` : ""}
            </div>
          </div>
        `}
      `;
    } else if (session.reviewSub === "colloc") {
      if (!session.mixQuizItems.length) buildMixedCollocQuiz();
      const items = session.mixQuizItems;
      const idx = session.mixQuizIdx;
      if (idx >= items.length) {
        body = `
          <div class="done-box">
            <div class="done-title">Xong lượt điền Collocation trộn: ${session.mixQuizScore}/${items.length}</div>
            <div class="done-sub">Luyện đều mỗi ngày 1 lượt 10 câu sẽ giúp bạn ghép động từ và giới từ tự nhiên không cần dịch trong đầu.</div>
            <button class="btn btn-primary btn-lg" style="margin-top:8px" data-mix-restart="1">Làm bộ 10 câu mới</button>
          </div>
        `;
      } else {
        const cur = items[idx];
        const picked = session.mixQuizPicked;
        const opts = deterministicShuffle(cur.options, `${cur.id}-mix`);
        const blankDisplay = picked ? cur.answer : "______";
        const blankCls = picked ? (picked === cur.answer ? "is-ok" : "is-err") : "";
        const sentenceHtml = esc(cur.gap_sentence).replace("___", `<span class="cloze-blank ${blankCls}">${esc(blankDisplay)}</span>`);
        body = `
          <div class="flashcard-panel">
            <div class="row-between wrap">
              <div class="row">
                <span class="pill pill-accent">${esc(cur.unitCode)}</span>
                <span class="pill">${esc(cur.pattern)}</span>
              </div>
              <span class="pill">Câu ${idx + 1}/${items.length}</span>
            </div>
            <div class="flashcard-stage" style="cursor:default;align-items:stretch">
              <div class="pill pill-accent" style="align-self:flex-start">Nghĩa: ${esc(cur.vi)}</div>
              <div class="cloze-sentence" style="margin:10px 0 6px">${sentenceHtml}</div>
              <div class="option-grid">
                ${opts.map((opt) => {
                  let cls = "";
                  if (picked) {
                    if (opt === cur.answer) cls = "is-ok";
                    else if (opt === picked) cls = "is-err";
                  }
                  return `<button class="opt-btn ${cls}" data-mix-pick="${esc(opt)}" ${picked ? "disabled" : ""}>${esc(opt)}</button>`;
                }).join("")}
              </div>
              ${picked ? `
                <div class="fc-answer">
                  <div class="fc-trap"><strong>Lưu ý:</strong> ${esc(cur.avoid)}</div>
                  <div class="fc-ex">
                    ${renderAudioBtn(cur.ex_audio, cur.ex)}
                    <div>
                      <div class="fc-ex-en">${esc(cur.ex)}</div>
                      <div class="fc-ex-vi">${esc(cur.ex_vi)}</div>
                    </div>
                  </div>
                </div>
              ` : ""}
            </div>
            ${picked ? `<button class="btn btn-primary btn-lg" style="width:100%" data-mix-next="1">${idx + 1 < items.length ? "Câu tiếp theo" : "Xem tổng điểm"}</button>` : ""}
          </div>
        `;
      }
    } else {
      const myWords = Store.get().myWords;
      body = `
        <div class="card">
          <h2 class="section-title">Thêm từ hoặc cụm gặp lúc đi làm</h2>
          <p class="page-sub" style="margin-bottom:12px">Từ mới lưu vào đây sẽ tự động vào hàng thẻ ôn tập trên máy này.</p>
          <form id="custom-word-form" class="form-grid">
            <input class="input-field" name="w" required placeholder="Từ / cụm tiếng Anh (vd: bell desk)">
            <input class="input-field" name="vi" required placeholder="Nghĩa tiếng Việt">
            <input class="input-field" name="note" placeholder="Ghi chú tình huống (không bắt buộc)">
            <button class="btn btn-primary" type="submit">Lưu từ</button>
          </form>
        </div>

        ${myWords.length ? `
          <div class="card">
            <div class="section-title">Sổ từ của bạn (${myWords.length})</div>
            <div class="ref-list">
              ${myWords.map((mw) => `
                <div class="ref-row" style="cursor:default">
                  <button class="btn-icon" data-play="" data-say="${esc(mw.w)}" aria-label="Đọc từ">${ICONS.vol}</button>
                  <div class="ref-main">
                    <div class="ref-en">${esc(mw.w)}</div>
                    <div class="ref-vi">${esc(mw.vi)}${mw.note ? ` · ${esc(mw.note)}` : ""}</div>
                  </div>
                  <button class="btn-icon" data-del-custom="${esc(mw.id)}" aria-label="Xóa từ">${ICONS.trash}</button>
                </div>
              `).join("")}
            </div>
          </div>
        ` : ""}
      `;
    }

    return `
      <div class="page-head">
        <div>
          <h1 class="page-title">Ôn tập và củng cố</h1>
          <p class="page-sub">Thẻ khó tự trồi lên đầu, kèm bài điền collocation và sổ từ gặp thực tế ở quầy.</p>
        </div>
        <div class="seg">
          <button class="seg-btn ${session.reviewSub === "srs" ? "is-active" : ""}" data-review-sub="srs">Thẻ đến hạn (${mastery.due})</button>
          <button class="seg-btn ${session.reviewSub === "colloc" ? "is-active" : ""}" data-review-sub="colloc">Điền cụm</button>
          <button class="seg-btn ${session.reviewSub === "custom" ? "is-active" : ""}" data-review-sub="custom">Từ ngoài quầy</button>
        </div>
      </div>
      ${body}
    `;
  }

  function renderLookup() {
    let body = "";
    if (session.lookupSub === "phrasebook") {
      const q = session.lookupQuery.trim().toLowerCase();
      const filter = session.lookupFilter;
      const results = [];

      for (const u of DATA.units) {
        if (filter === "all" || filter === "vocab") {
          for (const v of u.vocab) {
            const hay = `${v.w} ${v.vi} ${v.ex} ${v.ex_vi} ${u.title}`.toLowerCase();
            if (!q || hay.includes(q)) {
              results.push({ type: "Từ vựng", unit: u.code, en: v.w, vi: v.vi, ex: v.ex, audio: v.audio });
            }
          }
        }
        if (filter === "all" || filter === "colloc") {
          for (const c of u.collocations) {
            const hay = `${c.phrase} ${c.vi} ${c.ex} ${c.ex_vi} ${u.title}`.toLowerCase();
            if (!q || hay.includes(q)) {
              results.push({ type: "Collocation", unit: u.code, en: c.phrase, vi: c.vi, ex: c.ex, audio: c.audio });
            }
          }
        }
        if (filter === "all" || filter === "roleplay") {
          for (const r of u.roleplays) {
            const hay = `${r.situation} ${r.model_en} ${r.model_vi} ${r.guest_en} ${u.title}`.toLowerCase();
            if (!q || hay.includes(q)) {
              results.push({ type: "Câu mẫu quầy", unit: u.code, en: r.model_en, vi: r.model_vi, ex: r.situation, audio: r.model_audio });
            }
          }
        }
      }

      const shown = results.slice(0, 60);
      body = `
        <div class="row wrap" style="gap:10px">
          <input class="search-bar" id="lookup-search" placeholder="Gõ tiếng Việt hoặc tiếng Anh (vd: cọc, máy lạnh, sớm, hóa đơn, thẻ phòng)..." value="${esc(session.lookupQuery)}">
          <div class="seg">
            ${[
              ["all", "Tất cả"],
              ["roleplay", "Câu mẫu quầy"],
              ["colloc", "Collocation"],
              ["vocab", "Từ vựng"]
            ].map(([k, lbl]) => `
              <button class="seg-btn ${filter === k ? "is-active" : ""}" data-lookup-filter="${k}">${lbl}</button>
            `).join("")}
          </div>
        </div>

        <div class="card">
          <div class="row-between" style="margin-bottom:10px">
            <div class="section-title" style="margin:0">${q ? `Kết quả khớp "${esc(session.lookupQuery)}"` : "Cẩm nang mẫu câu tại quầy"}</div>
            <span class="pill">${results.length} mục</span>
          </div>
          <div class="ref-list" style="max-height:none">
            ${shown.length ? shown.map((item) => `
              <button class="ref-row" data-play="${esc(item.audio)}" data-say="${esc(item.en)}">
                <span class="btn-icon ${playingClipUrl === item.audio ? "is-playing" : ""}" aria-hidden="true">${ICONS.vol}</span>
                <div class="ref-main">
                  <div class="row wrap" style="gap:6px;margin-bottom:2px">
                    <span class="pill pill-accent" style="padding:2px 8px;font-size:11px">${esc(item.unit)}</span>
                    <span class="pill" style="padding:2px 8px;font-size:11px">${esc(item.type)}</span>
                  </div>
                  <div class="ref-en">${esc(item.en)}</div>
                  <div class="ref-vi">${esc(item.vi)}</div>
                  ${item.ex && item.type !== "Câu mẫu quầy" ? `<div style="font-size:12.5px;color:var(--mute);margin-top:2px">${esc(item.ex)}</div>` : ""}
                </div>
              </button>
            `).join("") : `<div style="padding:18px;text-align:center;color:var(--sub)">Không tìm thấy mục nào khớp. Thử từ ngắn hơn như "cọc", "hóa đơn", "phòng", "hủy".</div>`}
          </div>
        </div>
      `;
    } else {
      const natoMap = Object.fromEntries(DATA.nato.items.map((x) => [x.letter, x]));
      const chars = session.spellerInput.toUpperCase().replace(/[^A-Z0-9]/g, "").split("");
      body = `
        <div class="card">
          <h2 class="section-title">Thử đánh vần họ khách hoặc mã đặt phòng</h2>
          <p class="page-sub" style="margin-bottom:10px">${esc(DATA.nato.tip)}</p>
          <div class="row wrap">
            <input class="input-field" id="speller-input" style="max-width:340px;font-weight:700;letter-spacing:0.06em"
              placeholder="Gõ tên hoặc mã (vd: SCHMIDT, HT4918)" value="${esc(session.spellerInput)}">
            ${chars.length ? `<button class="btn btn-primary" data-spell-play="1">Đọc to từng chữ</button>` : ""}
          </div>
          ${chars.length ? `
            <div class="speller-result">
              ${chars.map((ch) => {
                const it = natoMap[ch];
                return it
                  ? `<button class="speller-chip" data-play="${esc(it.audio)}" data-say="${esc(it.sample)}"><b>${ch}</b> · ${esc(it.word)}</button>`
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
                <div class="nato-word">${esc(it.word)}</div>
                <div class="nato-ipa">${esc(it.ipa)}</div>
              </div>
            </button>
          `).join("")}
        </div>
      `;
    }

    return `
      <div class="page-head">
        <div>
          <h1 class="page-title">Tra nhanh đứng quầy</h1>
          <p class="page-sub">Mở tra câu chuẩn ngay trên điện thoại hoặc luyện đánh vần tên khách qua điện thoại.</p>
        </div>
        <div class="seg">
          <button class="seg-btn ${session.lookupSub === "phrasebook" ? "is-active" : ""}" data-lookup-sub="phrasebook">Cẩm nang quầy</button>
          <button class="seg-btn ${session.lookupSub === "nato" ? "is-active" : ""}" data-lookup-sub="nato">Bảng NATO (A-Z)</button>
        </div>
      </div>
      ${body}
    `;
  }

  function renderSidebar(dueCount) {
    const isDark = Store.get().theme === "dark";
    return `
      <aside class="sidebar">
        <div class="brand">
          <div class="brand-mark">${ICONS.bell}</div>
          <div>
            <div class="brand-title">Front Desk English</div>
            <div class="brand-sub">Lễ tân khách sạn · A2-B1</div>
          </div>
        </div>

        <nav class="nav-list" aria-label="Điều hướng chính">
          <button class="nav-item ${route.tab === "today" ? "is-active" : ""}" data-nav="today">${ICONS.home}<span>Hôm nay</span></button>
          <button class="nav-item ${route.tab === "shifts" ? "is-active" : ""}" data-nav="shifts">${ICONS.map}<span>8 ca trực</span></button>
          <button class="nav-item ${route.tab === "review" ? "is-active" : ""}" data-nav="review">
            ${ICONS.repeat}<span>Ôn tập</span>
            ${dueCount > 0 ? `<span class="nav-badge">${dueCount}</span>` : ""}
          </button>
          <button class="nav-item ${route.tab === "lookup" ? "is-active" : ""}" data-nav="lookup">${ICONS.search}<span>Tra nhanh</span></button>
        </nav>

        <div class="sidebar-section">Lối tắt 8 ca</div>
        <div class="sidebar-shifts">
          ${DATA.units.map((u) => {
            const done = Store.isUnitDone(u.id);
            const active = route.tab === "unit" && route.unitId === u.id;
            return `
              <button class="shift-mini ${done ? "is-done" : ""} ${active ? "is-active" : ""}" data-open-unit="${esc(u.id)}" data-open-step="${nextUnfinishedStep(u.id)}">
                <span class="shift-num">${done ? ICONS.check : String(u.number).padStart(2, "0")}</span>
                <span class="shift-mini-label">${esc(u.title)}</span>
              </button>
            `;
          }).join("")}
        </div>

        <div class="sidebar-foot">
          <button class="btn btn-sm" style="flex:1" data-toggle-theme="1">${isDark ? ICONS.sun : ICONS.moon}<span>${isDark ? "Nền sáng" : "Nền tối"}</span></button>
          <button class="btn btn-sm" data-open-settings="1" aria-label="Sao lưu và cài đặt">${ICONS.gear}<span>Sao lưu</span></button>
        </div>
      </aside>
    `;
  }

  function renderMobileChrome(dueCount) {
    const isDark = Store.get().theme === "dark";
    return {
      top: `
        <header class="mobile-bar">
          <div class="row" style="gap:9px">
            <div class="brand-mark" style="width:32px;height:32px;border-radius:9px">${ICONS.bell}</div>
            <div>
              <div class="brand-title" style="font-size:14px">Front Desk English</div>
              <div class="brand-sub" style="font-size:11px">Lễ tân khách sạn · A2-B1</div>
            </div>
          </div>
          <div class="row" style="gap:6px">
            <button class="btn-icon" data-toggle-theme="1" aria-label="Đổi giao diện sáng tối">${isDark ? ICONS.sun : ICONS.moon}</button>
            <button class="btn-icon" data-open-settings="1" aria-label="Sao lưu và cài đặt">${ICONS.gear}</button>
          </div>
        </header>
      `,
      bottom: `
        <nav class="bottom-nav" aria-label="Điều hướng điện thoại">
          <button class="bnav-btn ${route.tab === "today" ? "is-active" : ""}" data-nav="today">${ICONS.home}<span>Hôm nay</span></button>
          <button class="bnav-btn ${route.tab === "shifts" || route.tab === "unit" ? "is-active" : ""}" data-nav="shifts">${ICONS.map}<span>8 ca</span></button>
          <button class="bnav-btn ${route.tab === "review" ? "is-active" : ""}" data-nav="review">
            ${ICONS.repeat}<span>Ôn tập</span>
            ${dueCount > 0 ? `<span class="bnav-dot">${dueCount > 99 ? "99+" : dueCount}</span>` : ""}
          </button>
          <button class="bnav-btn ${route.tab === "lookup" ? "is-active" : ""}" data-nav="lookup">${ICONS.search}<span>Tra nhanh</span></button>
        </nav>
      `
    };
  }

  function render() {
    if (!DATA) return;
    const dueCount = getDueCards().length;
    const mobile = renderMobileChrome(dueCount);
    let viewHtml = "";
    if (route.tab === "today") viewHtml = renderToday();
    else if (route.tab === "shifts") viewHtml = renderShifts();
    else if (route.tab === "unit") viewHtml = renderUnit();
    else if (route.tab === "review") viewHtml = renderReview();
    else if (route.tab === "lookup") viewHtml = renderLookup();

    const prevTranscriptScroll = document.getElementById("d-transcript")?.scrollTop ?? 0;
    const appEl = document.getElementById("app");
    appEl.innerHTML = `
      ${renderSidebar(dueCount)}
      <div class="main-wrap">
        ${mobile.top}
        <main class="main">${viewHtml}</main>
        ${mobile.bottom}
      </div>
    `;
    const newTranscript = document.getElementById("d-transcript");
    if (newTranscript && prevTranscriptScroll) newTranscript.scrollTop = prevTranscriptScroll;

    // Keep focus on active inputs cleanly
    if (route.tab === "unit" && route.step === "vocab" && session.vocabMode === "type" && !session.vocabTypeResult) {
      const inp = document.getElementById("vocab-type-input");
      if (inp) inp.focus();
    }
  }

  /* ==================== SETTINGS & BACKUP MODAL ==================== */

  function openSettingsModal() {
    const code = Store.exportCode();
    const root = document.getElementById("modal-root");
    root.innerHTML = `
      <div class="modal-backdrop">
        <div class="modal-sheet">
          <div class="row-between">
            <h2 class="section-title" style="margin:0">Sao lưu tiến độ và cài app</h2>
            <button class="btn btn-sm" data-close-modal="1">Đóng</button>
          </div>

          <div class="card-raised">
            <div style="font-weight:700;font-size:14px">Cài lên màn hình chính điện thoại (học offline)</div>
            <div style="font-size:13px;color:var(--sub);margin-top:4px">
              iPhone (Safari): bấm nút Chia sẻ ở đáy màn hình, chọn <strong>Thêm vào MH chính</strong>.<br>
              Android (Chrome): bấm menu 3 chấm góc trên, chọn <strong>Thêm vào màn hình chính</strong>.
            </div>
          </div>

          <div>
            <div style="font-weight:700;font-size:14px;margin-bottom:4px">Chuyển tiến độ giữa điện thoại và máy tính</div>
            <div style="font-size:13px;color:var(--sub);margin-bottom:8px">Sao chép mã này ở máy cũ rồi dán vào máy mới, không cần tạo tài khoản.</div>
            <textarea class="code-area" id="backup-code-box" spellcheck="false">${esc(code)}</textarea>
            <div class="row wrap" style="margin-top:8px">
              <button class="btn btn-primary btn-sm" id="btn-copy-code">Sao chép mã hiện tại</button>
              <button class="btn btn-sm" id="btn-import-code">Khôi phục từ mã đã dán</button>
            </div>
          </div>

          <div style="border-top:1px solid var(--raised);padding-top:12px" class="row-between">
            <span style="font-size:13px;color:var(--sub)">Muốn học lại sạch từ đầu?</span>
            <button class="btn btn-err-soft btn-sm" id="btn-reset-all">Xóa toàn bộ tiến độ</button>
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
        showToast("Đã chọn mã, bạn bấm Sao chép nhé");
      }
    };

    document.getElementById("btn-import-code").onclick = () => {
      const val = document.getElementById("backup-code-box").value;
      try {
        Store.importCode(val);
        applyTheme();
        root.innerHTML = "";
        showToast("Đã khôi phục tiến độ thành công");
        render();
      } catch (err) {
        showToast(err.message || "Mã sao lưu không đúng");
      }
    };

    document.getElementById("btn-reset-all").onclick = () => {
      if (!window.confirm("Xóa toàn bộ tiến độ và lịch ôn trên máy này?")) return;
      Store.resetAll();
      root.innerHTML = "";
      showToast("Đã đặt lại tiến độ");
      navigate("today");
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

    const navEl = e.target.closest("[data-nav]");
    if (navEl) {
      navigate(navEl.dataset.nav);
      return;
    }

    const openUnitEl = e.target.closest("[data-open-unit]");
    if (openUnitEl) {
      navigate("unit", openUnitEl.dataset.openUnit, openUnitEl.dataset.openStep);
      return;
    }

    const openRevColloc = e.target.closest("[data-open-review-colloc]");
    if (openRevColloc) {
      session.reviewSub = "colloc";
      buildMixedCollocQuiz();
      navigate("review");
      return;
    }

    const openNato = e.target.closest("[data-open-nato]");
    if (openNato) {
      session.lookupSub = "nato";
      navigate("lookup");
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

    /* Unit stepper */
    const stepEl = e.target.closest("[data-unit-step]");
    if (stepEl) {
      navigate("unit", route.unitId, stepEl.dataset.unitStep);
      return;
    }

    /* Step 1: Vocab */
    const vMode = e.target.closest("[data-vocab-mode]");
    if (vMode) {
      session.vocabMode = vMode.dataset.vocabMode;
      session.vocabFlipped = false;
      session.vocabTyped = "";
      session.vocabTypeResult = null;
      session.vocabHint = false;
      render();
      return;
    }

    const vFlip = e.target.closest("[data-vocab-flip]");
    if (vFlip && !session.vocabFlipped) {
      session.vocabFlipped = true;
      const u = getUnit(route.unitId);
      const cur = u.vocab.find((x) => x.id === session.vocabQueue[0]);
      if (cur) AudioCtl.playClip(cur.audio, cur.w);
      render();
      return;
    }

    const vGrade = e.target.closest("[data-vocab-grade]");
    if (vGrade) {
      const ok = vGrade.dataset.vocabGrade === "1";
      const id = session.vocabQueue.shift();
      if (id) {
        Store.gradeCard(id, ok);
        if (!ok) session.vocabQueue.push(id);
      }
      session.vocabFlipped = false;
      if (!session.vocabQueue.length) {
        Store.setUnitStep(route.unitId, "vocab", true);
      }
      render();
      return;
    }

    const vRestart = e.target.closest("[data-vocab-restart]");
    if (vRestart) {
      const u = getUnit(route.unitId);
      session.vocabQueue = u.vocab.map((v) => v.id);
      session.vocabFlipped = false;
      session.vocabTyped = "";
      session.vocabTypeResult = null;
      render();
      return;
    }

    const vHint = e.target.closest("[data-vocab-hint]");
    if (vHint) {
      session.vocabHint = true;
      render();
      return;
    }

    const vTypeNext = e.target.closest("[data-vocab-type-next]");
    if (vTypeNext) {
      const id = session.vocabQueue.shift();
      if (id && session.vocabTypeResult) {
        Store.gradeCard(id, session.vocabTypeResult.ok);
        if (!session.vocabTypeResult.ok) session.vocabQueue.push(id);
      }
      session.vocabTyped = "";
      session.vocabTypeResult = null;
      session.vocabHint = false;
      if (!session.vocabQueue.length) {
        Store.setUnitStep(route.unitId, "vocab", true);
      }
      render();
      return;
    }

    /* Step 2: Collocation */
    const cMode = e.target.closest("[data-colloc-mode]");
    if (cMode) {
      session.collocMode = cMode.dataset.collocMode;
      session.collocFlipped = false;
      if (session.collocMode === "quiz" && session.collocQuizIdx >= getUnit(route.unitId).collocations.length) {
        session.collocQuizIdx = 0;
        session.collocQuizPicked = null;
        session.collocQuizScore = 0;
      }
      render();
      return;
    }

    const cFlip = e.target.closest("[data-colloc-flip]");
    if (cFlip && !session.collocFlipped) {
      session.collocFlipped = true;
      const u = getUnit(route.unitId);
      const cur = u.collocations.find((x) => x.id === session.collocQueue[0]);
      if (cur) AudioCtl.playClip(cur.audio, cur.phrase);
      render();
      return;
    }

    const cGrade = e.target.closest("[data-colloc-grade]");
    if (cGrade) {
      const ok = cGrade.dataset.collocGrade === "1";
      const id = session.collocQueue.shift();
      if (id) {
        Store.gradeCard(id, ok);
        if (!ok) session.collocQueue.push(id);
      }
      session.collocFlipped = false;
      if (!session.collocQueue.length) {
        Store.setUnitStep(route.unitId, "colloc", true);
      }
      render();
      return;
    }

    const cPick = e.target.closest("[data-colloc-pick]");
    if (cPick) {
      const u = getUnit(route.unitId);
      const cur = u.collocations[session.collocQuizIdx];
      const val = cPick.dataset.collocPick;
      session.collocQuizPicked = val;
      const ok = val === cur.answer;
      if (ok) session.collocQuizScore += 1;
      Store.gradeCard(cur.id, ok);
      AudioCtl.playClip(cur.ex_audio, cur.ex);
      render();
      return;
    }

    const cNext = e.target.closest("[data-colloc-quiz-next]");
    if (cNext) {
      session.collocQuizIdx += 1;
      session.collocQuizPicked = null;
      if (session.collocQuizIdx >= getUnit(route.unitId).collocations.length) {
        Store.setUnitStep(route.unitId, "colloc", true);
      }
      render();
      return;
    }

    const cQuizRestart = e.target.closest("[data-colloc-quiz-restart]");
    if (cQuizRestart) {
      session.collocQuizIdx = 0;
      session.collocQuizPicked = null;
      session.collocQuizScore = 0;
      render();
      return;
    }

    /* Step 3: Listening */
    const dIdx = e.target.closest("[data-dialogue-idx]");
    if (dIdx) {
      const u = getUnit(route.unitId);
      session.dialogueIdx = Number(dIdx.dataset.dialogueIdx);
      session.peekedLines = {};
      setupDialogueAudio(u.dialogues[session.dialogueIdx]);
      render();
      return;
    }

    const dToggle = e.target.closest("[data-d-toggle]");
    if (dToggle && dPlayer) {
      dPlayer.toggle();
      return;
    }

    const dJump = e.target.closest("[data-d-jump]");
    if (dJump && dPlayer) {
      dPlayer.jumpLine(Number(dJump.dataset.dJump));
      return;
    }

    const dLoop = e.target.closest("[data-d-loop]");
    if (dLoop && dPlayer) {
      const loopAt = dPlayer.toggleLoop();
      showToast(loopAt >= 0 ? "Đang lặp lại câu hiện tại" : "Đã tắt lặp câu");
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

    const seekBar = e.target.closest("#d-seek-bar");
    if (seekBar && dPlayer) {
      const rect = seekBar.getBoundingClientRect();
      const ratio = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
      const dur = session.dState.duration || getUnit(route.unitId).dialogues[session.dialogueIdx].duration || 1;
      dPlayer.seek(ratio * dur, !session.dState.paused);
      return;
    }

    const dHide = e.target.closest("[data-d-hide]");
    if (dHide) {
      session.hideLines = !session.hideLines;
      session.peekedLines = {};
      render();
      return;
    }

    const dVi = e.target.closest("[data-d-vi]");
    if (dVi) {
      session.showVi = !session.showVi;
      render();
      return;
    }

    const bubbleRow = e.target.closest(".bubble-row[data-line-idx]");
    if (bubbleRow && dPlayer) {
      const idx = Number(bubbleRow.dataset.lineIdx);
      const d = getUnit(route.unitId).dialogues[session.dialogueIdx];
      if (session.hideLines) {
        const key = `${d.id}-${idx}`;
        if (!session.peekedLines[key]) {
          session.peekedLines[key] = true;
          bubbleRow.classList.add("is-peek");
        }
      }
      dPlayer.playLine(idx);
      return;
    }

    const termChip = e.target.closest("[data-d-term]");
    if (termChip && dPlayer) {
      const term = termChip.dataset.dTerm.replace(/\.\.\./g, "").trim().toLowerCase();
      const d = getUnit(route.unitId).dialogues[session.dialogueIdx];
      const idx = d.lines.findIndex((ln) => ln.en.toLowerCase().includes(term.split(" ")[0]));
      const exact = d.lines.findIndex((ln) => ln.en.toLowerCase().includes(term));
      const target = exact >= 0 ? exact : idx;
      if (target >= 0) {
        dPlayer.playLine(target);
      } else {
        showToast(`Cụm "${term}" nằm trong ngữ cảnh bài này`);
      }
      return;
    }

    const dQuiz = e.target.closest("[data-d-quiz]");
    if (dQuiz) {
      const u = getUnit(route.unitId);
      const d = u.dialogues[session.dialogueIdx];
      const qi = Number(dQuiz.dataset.dQuiz);
      const oi = Number(dQuiz.dataset.dOpt);
      if (!session.quizPicked[d.id]) session.quizPicked[d.id] = {};
      session.quizPicked[d.id][qi] = oi;
      const picked = session.quizPicked[d.id];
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
      const d = getUnit(route.unitId).dialogues[session.dialogueIdx];
      session.peekedLines[`${d.id}-${lineIdx}`] = true;
      dPlayer.playLine(lineIdx);
      const row = document.querySelector(`.bubble-row[data-line-idx="${lineIdx}"]`);
      if (row) row.classList.add("is-peek");
      return;
    }

    /* Step 4: Roleplay */
    const rMode = e.target.closest("[data-role-mode]");
    if (rMode) {
      session.roleMode = rMode.dataset.roleMode;
      session.rolePicked = null;
      session.roleRevealed = false;
      const u = getUnit(route.unitId);
      if (session.roleMode === "self" && !session.roleQueue.length) {
        session.roleQueue = u.roleplays.map((r) => r.id);
      }
      render();
      return;
    }

    const rHideG = e.target.closest("[data-role-hide-guest]");
    if (rHideG) {
      session.roleHideGuest = !session.roleHideGuest;
      render();
      return;
    }

    const rPick = e.target.closest("[data-role-pick]");
    if (rPick) {
      const u = getUnit(route.unitId);
      const cur = u.roleplays[session.roleIdx];
      const idx = Number(rPick.dataset.rolePick);
      session.rolePicked = idx;
      Store.markRoleplay(cur.id, u.id, u.roleplays);
      AudioCtl.playClip(cur.model_audio, cur.model_en);
      render();
      return;
    }

    const rNext = e.target.closest("[data-role-next]");
    if (rNext) {
      session.roleIdx += 1;
      session.rolePicked = null;
      render();
      return;
    }

    const rReveal = e.target.closest("[data-role-reveal]");
    if (rReveal) {
      session.roleRevealed = true;
      const u = getUnit(route.unitId);
      const cur = u.roleplays.find((r) => r.id === session.roleQueue[0]);
      if (cur) AudioCtl.playClip(cur.model_audio, cur.model_en);
      render();
      return;
    }

    const rSelf = e.target.closest("[data-role-self]");
    if (rSelf) {
      const ok = rSelf.dataset.roleSelf === "1";
      const id = session.roleQueue.shift();
      const u = getUnit(route.unitId);
      if (id) {
        if (ok) Store.markRoleplay(id, u.id, u.roleplays);
        else session.roleQueue.push(id);
      }
      session.roleRevealed = false;
      render();
      return;
    }

    const rRestart = e.target.closest("[data-role-restart]");
    if (rRestart) {
      const u = getUnit(route.unitId);
      session.roleIdx = 0;
      session.rolePicked = null;
      session.roleRevealed = false;
      session.roleQueue = u.roleplays.map((r) => r.id);
      render();
      return;
    }

    /* Review tab */
    const revSub = e.target.closest("[data-review-sub]");
    if (revSub) {
      session.reviewSub = revSub.dataset.reviewSub;
      if (session.reviewSub === "srs") {
        session.reviewQueue = getDueCards().map((c) => c.id);
        session.reviewFlipped = false;
      } else if (session.reviewSub === "colloc" && !session.mixQuizItems.length) {
        buildMixedCollocQuiz();
      }
      render();
      return;
    }

    const revFlip = e.target.closest("[data-review-flip]");
    if (revFlip && !session.reviewFlipped) {
      session.reviewFlipped = true;
      const cat = allCardsCatalog();
      const cur = cat.find((x) => x.id === session.reviewQueue[0]);
      if (cur) AudioCtl.playClip(cur.audio, cur.en);
      render();
      return;
    }

    const revGrade = e.target.closest("[data-review-grade]");
    if (revGrade) {
      const ok = revGrade.dataset.reviewGrade === "1";
      const id = session.reviewQueue.shift();
      if (id) {
        if (!session.reviewExtra) Store.gradeCard(id, ok);
        if (!ok) session.reviewQueue.push(id);
      }
      session.reviewFlipped = false;
      render();
      return;
    }

    const revExtra = e.target.closest("[data-review-extra]");
    if (revExtra) {
      const studied = Object.keys(Store.get().srs);
      session.reviewQueue = deterministicShuffle(studied, String(Date.now())).slice(0, 10);
      session.reviewFlipped = false;
      session.reviewExtra = true;
      render();
      return;
    }

    const mixPick = e.target.closest("[data-mix-pick]");
    if (mixPick) {
      const cur = session.mixQuizItems[session.mixQuizIdx];
      const val = mixPick.dataset.mixPick;
      session.mixQuizPicked = val;
      const ok = val === cur.answer;
      if (ok) session.mixQuizScore += 1;
      Store.gradeCard(cur.id, ok);
      AudioCtl.playClip(cur.ex_audio, cur.ex);
      render();
      return;
    }

    const mixNext = e.target.closest("[data-mix-next]");
    if (mixNext) {
      session.mixQuizIdx += 1;
      session.mixQuizPicked = null;
      render();
      return;
    }

    const mixRestart = e.target.closest("[data-mix-restart]");
    if (mixRestart) {
      buildMixedCollocQuiz();
      render();
      return;
    }

    const delCustom = e.target.closest("[data-del-custom]");
    if (delCustom) {
      Store.deleteCustomWord(delCustom.dataset.delCustom);
      showToast("Đã xóa khỏi sổ từ");
      render();
      return;
    }

    /* Lookup & NATO */
    const lSub = e.target.closest("[data-lookup-sub]");
    if (lSub) {
      session.lookupSub = lSub.dataset.lookupSub;
      render();
      return;
    }

    const lFilter = e.target.closest("[data-lookup-filter]");
    if (lFilter) {
      session.lookupFilter = lFilter.dataset.lookupFilter;
      render();
      return;
    }

    const spellPlay = e.target.closest("[data-spell-play]");
    if (spellPlay) {
      const natoMap = Object.fromEntries(DATA.nato.items.map((x) => [x.letter, x]));
      const chars = session.spellerInput.toUpperCase().replace(/[^A-Z0-9]/g, "").split("");
      const spoken = chars.map((ch) => (natoMap[ch] ? `${ch} as in ${natoMap[ch].word}` : ch)).join(", ");
      AudioCtl.speakFallback(spoken);
      return;
    }
  });

  document.addEventListener("input", (e) => {
    if (e.target.id === "vocab-type-input") {
      session.vocabTyped = e.target.value;
    } else if (e.target.id === "lookup-search") {
      session.lookupQuery = e.target.value;
      const pos = e.target.selectionStart;
      render();
      const el = document.getElementById("lookup-search");
      if (el) {
        el.focus();
        el.setSelectionRange(pos, pos);
      }
    } else if (e.target.id === "speller-input") {
      session.spellerInput = e.target.value;
      const pos = e.target.selectionStart;
      render();
      const el = document.getElementById("speller-input");
      if (el) {
        el.focus();
        el.setSelectionRange(pos, pos);
      }
    }
  });

  document.addEventListener("submit", (e) => {
    if (e.target.id === "vocab-type-form") {
      e.preventDefault();
      const u = getUnit(route.unitId);
      const cur = u.vocab.find((v) => v.id === session.vocabQueue[0]);
      if (!cur) return;
      const norm = (s) => s.trim().toLowerCase().replace(/[-\u2013\u2014]/g, " ").replace(/\s+/g, " ");
      const ok = norm(session.vocabTyped) === norm(cur.w);
      session.vocabTypeResult = { ok };
      AudioCtl.playClip(cur.audio, cur.w);
      render();
    } else if (e.target.id === "custom-word-form") {
      e.preventDefault();
      const fd = new FormData(e.target);
      const w = String(fd.get("w") || "").trim();
      const vi = String(fd.get("vi") || "").trim();
      const note = String(fd.get("note") || "").trim();
      if (!w || !vi) return;
      Store.addCustomWord(w, vi, note);
      showToast(`Đã lưu "${w}" vào sổ và lịch ôn`);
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

    // Desktop shortcuts for flashcards
    const isVocabCards = route.tab === "unit" && route.step === "vocab" && session.vocabMode === "cards" && session.vocabQueue.length;
    const isCollocCards = route.tab === "unit" && route.step === "colloc" && session.collocMode === "cards" && session.collocQueue.length;
    const isRevCards = route.tab === "review" && session.reviewSub === "srs" && session.reviewQueue.length;

    if (isVocabCards || isCollocCards || isRevCards) {
      if (e.code === "Space") {
        e.preventDefault();
        if (isVocabCards && !session.vocabFlipped) document.querySelector("[data-vocab-flip]")?.click();
        else if (isCollocCards && !session.collocFlipped) document.querySelector("[data-colloc-flip]")?.click();
        else if (isRevCards && !session.reviewFlipped) document.querySelector("[data-review-flip]")?.click();
      } else if (e.key === "1") {
        if (isVocabCards && session.vocabFlipped) document.querySelector('[data-vocab-grade="0"]')?.click();
        else if (isCollocCards && session.collocFlipped) document.querySelector('[data-colloc-grade="0"]')?.click();
        else if (isRevCards && session.reviewFlipped) document.querySelector('[data-review-grade="0"]')?.click();
      } else if (e.key === "2") {
        if (isVocabCards && session.vocabFlipped) document.querySelector('[data-vocab-grade="1"]')?.click();
        else if (isCollocCards && session.collocFlipped) document.querySelector('[data-colloc-grade="1"]')?.click();
        else if (isRevCards && session.reviewFlipped) document.querySelector('[data-review-grade="1"]')?.click();
      } else if (e.key.toLowerCase() === "r") {
        document.querySelector(".flashcard-stage [data-play]")?.click();
      }
    } else if (route.tab === "unit" && route.step === "listen" && dPlayer) {
      if (e.code === "Space") {
        e.preventDefault();
        dPlayer.toggle();
      }
    }
  });

  AudioCtl.setClipListener((url) => {
    playingClipUrl = url;
    document.querySelectorAll("[data-play]").forEach((btn) => {
      if (btn.classList.contains("btn-icon")) {
        btn.classList.toggle("is-playing", !!url && btn.dataset.play === url);
      }
    });
  });

  window.addEventListener("hashchange", () => {
    const parsed = parseHash();
    navigate(parsed.tab, parsed.unitId, parsed.step);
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

    const initial = parseHash();
    navigate(initial.tab, initial.unitId, initial.step);

    if ("serviceWorker" in navigator) {
      navigator.serviceWorker.register("sw.js").catch(() => {});
    }
  }

  boot();
})();
