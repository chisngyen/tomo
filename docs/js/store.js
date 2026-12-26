/* Local persistence, SM-2 spaced repetition, 14-day forecast, pie-clock stats, and per-word tick */
window.FDStore = (() => {
  const KEY = "fd_english_state_v1";
  const INTERVALS = [1, 3, 7, 14, 30, 60];

  function todayStr() {
    const d = new Date();
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, "0");
    const day = String(d.getDate()).padStart(2, "0");
    return `${y}-${m}-${day}`;
  }

  function addDays(dateStr, days) {
    const [y, m, d] = dateStr.split("-").map(Number);
    const dt = new Date(y, m - 1, d);
    dt.setDate(dt.getDate() + days);
    const ny = dt.getFullYear();
    const nm = String(dt.getMonth() + 1).padStart(2, "0");
    const nd = String(dt.getDate()).padStart(2, "0");
    return `${ny}-${nm}-${nd}`;
  }

  function diffDays(fromStr, toStr) {
    const [y1, m1, d1] = fromStr.split("-").map(Number);
    const [y2, m2, d2] = toStr.split("-").map(Number);
    const t1 = Date.UTC(y1, m1 - 1, d1);
    const t2 = Date.UTC(y2, m2 - 1, d2);
    return Math.round((t2 - t1) / 86400000);
  }

  function defaultState() {
    return {
      v: 1,
      theme: "light",
      speed: 1,
      activeUnit: "b01",
      srs: {},          // id -> { ivl, due, lapses, reps, seen }
      off: {},          // id -> true (unchecked / skipped from review, like bo_on in Obsidian)
      steps: {},        // unitId -> { vocab, colloc, listen, roleplay }
      dialogDone: {},   // dialogueId -> { score, total }
      roleDone: {},     // roleplayId -> true
      days: [],
      myWords: []
    };
  }

  function load() {
    try {
      const raw = localStorage.getItem(KEY);
      if (!raw) return defaultState();
      const parsed = JSON.parse(raw);
      return { ...defaultState(), ...parsed, off: parsed.off || {} };
    } catch {
      return defaultState();
    }
  }

  let state = load();

  function save() {
    try {
      localStorage.setItem(KEY, JSON.stringify(state));
    } catch {
      /* ignore */
    }
  }

  function touchDay() {
    const t = todayStr();
    if (!state.days.includes(t)) {
      state.days.push(t);
      state.days.sort();
      if (state.days.length > 365) state.days = state.days.slice(-365);
    }
  }

  function isOff(id) {
    return !!state.off[id];
  }

  function toggleOff(id) {
    if (state.off[id]) delete state.off[id];
    else state.off[id] = true;
    save();
    return !!state.off[id];
  }

  function nextGoodInterval(id) {
    const rec = state.srs[id];
    const curIvl = rec?.ivl || 0;
    for (const step of INTERVALS) {
      if (step > curIvl) return step;
    }
    return INTERVALS[INTERVALS.length - 1];
  }

  function formatInterval(days) {
    if (days <= 0) return "10 phút";
    if (days === 1) return "1 ngày";
    if (days >= 30) return `${Math.round(days / 30)} tháng`;
    return `${days} ngày`;
  }

  function gradeCard(id, remembered) {
    touchDay();
    const t = todayStr();
    const prev = state.srs[id] || { ivl: 0, due: t, lapses: 0, reps: 0, seen: t };
    if (!remembered) {
      state.srs[id] = {
        ivl: 0,
        due: t,
        lapses: (prev.lapses || 0) + 1,
        reps: prev.reps || 0,
        seen: t
      };
    } else {
      const nextIvl = nextGoodInterval(id);
      state.srs[id] = {
        ivl: nextIvl,
        due: addDays(t, nextIvl),
        lapses: prev.lapses || 0,
        reps: (prev.reps || 0) + 1,
        seen: t
      };
    }
    save();
    return state.srs[id];
  }

  function cardStatus(id) {
    if (state.off[id]) return "off";
    const rec = state.srs[id];
    if (!rec) return "new";
    const t = todayStr();
    if ((rec.ivl || 0) === 0 || rec.due <= t) return "due";
    if (rec.ivl >= 7) return "solid";
    return "learning";
  }

  function isDue(id) {
    if (state.off[id]) return false;
    const rec = state.srs[id];
    if (!rec) return false;
    return (rec.ivl || 0) === 0 || rec.due <= todayStr();
  }

  // Pie-clock stat for a set of card IDs (same formula as Obsidian roots.js: full = 14 days)
  function deckClock(ids) {
    const fullDays = 14;
    const t = todayStr();
    const active = ids.filter((id) => !state.off[id]);
    if (!active.length) return { due: 0, k: 0, pct: 1, soon: false, empty: true, tot: 0 };
    let due = 0;
    let minK = Infinity;
    let fillSum = 0;
    let hasSched = false;
    for (const id of active) {
      const rec = state.srs[id];
      if (!rec) continue;
      hasSched = true;
      const k = (rec.ivl || 0) === 0 ? 0 : Math.max(0, diffDays(t, rec.due));
      if (k <= 0) due += 1;
      else {
        if (k < minK) minK = k;
        fillSum += Math.min(1, k / fullDays);
      }
    }
    if (due > 0) return { due, k: 0, pct: 0, soon: false, tot: active.length };
    if (!hasSched || !Number.isFinite(minK)) return { due: 0, k: 0, pct: 1, soon: false, empty: true, tot: active.length };
    const pct = Math.max(0.08, Math.min(1, fillSum / active.length));
    return { due: 0, k: minK, pct, soon: minK === 1, tot: active.length };
  }

  // 14-day due forecast + 3-tier mastery breakdown (matching Obsidian rt-plan)
  function buildPlan(allIds) {
    const t = todayStr();
    const days = Array(14).fill(0);
    let solid = 0, learning = 0, due = 0;
    for (const id of allIds) {
      if (state.off[id]) continue;
      const rec = state.srs[id];
      if (!rec) continue;
      const k = (rec.ivl || 0) === 0 ? 0 : diffDays(t, rec.due);
      if (k <= 0) {
        due += 1;
        days[0] += 1;
      } else {
        if (k < 14) days[k] += 1;
        if (rec.ivl >= 7) solid += 1;
        else learning += 1;
      }
    }
    return { days, tiers: [solid, learning, due], today: t };
  }

  function setUnitStep(unitId, stepKey, done = true) {
    touchDay();
    if (!state.steps[unitId]) {
      state.steps[unitId] = { vocab: false, colloc: false, listen: false, roleplay: false };
    }
    state.steps[unitId][stepKey] = done;
    save();
  }

  function getUnitSteps(unitId) {
    return state.steps[unitId] || { vocab: false, colloc: false, listen: false, roleplay: false };
  }

  function markDialogue(dialogueId, unitId, score, total, unitDialogues) {
    touchDay();
    const prev = state.dialogDone[dialogueId];
    if (!prev || score >= prev.score) state.dialogDone[dialogueId] = { score, total };
    if (unitDialogues.every((d) => !!state.dialogDone[d.id])) setUnitStep(unitId, "listen", true);
    else save();
  }

  function toggleDialogueDone(dialogueId, unitId, unitDialogues) {
    touchDay();
    if (state.dialogDone[dialogueId]) delete state.dialogDone[dialogueId];
    else state.dialogDone[dialogueId] = { score: 3, total: 3 };
    setUnitStep(unitId, "listen", unitDialogues.every((d) => !!state.dialogDone[d.id]));
  }

  function markRoleplay(roleId, unitId, unitRoleplays) {
    touchDay();
    state.roleDone[roleId] = true;
    if (unitRoleplays.every((r) => !!state.roleDone[r.id])) setUnitStep(unitId, "roleplay", true);
    else save();
  }

  function toggleRoleplayDone(roleId, unitId, unitRoleplays) {
    touchDay();
    if (state.roleDone[roleId]) delete state.roleDone[roleId];
    else state.roleDone[roleId] = true;
    setUnitStep(unitId, "roleplay", unitRoleplays.every((r) => !!state.roleDone[r.id]));
  }

  function addCustomWord(w, vi, note) {
    touchDay();
    const id = `my-${Date.now().toString(36)}`;
    const item = { id, w: w.trim(), vi: vi.trim(), note: (note || "").trim(), created: todayStr() };
    state.myWords.unshift(item);
    state.srs[id] = { ivl: 0, due: todayStr(), lapses: 0, reps: 0, seen: todayStr() };
    save();
    return item;
  }

  function deleteCustomWord(id) {
    state.myWords = state.myWords.filter((x) => x.id !== id);
    delete state.srs[id];
    delete state.off[id];
    save();
  }

  function setTheme(theme) {
    state.theme = theme === "dark" ? "dark" : "light";
    save();
  }

  function setSpeed(speed) {
    state.speed = speed;
    save();
  }

  function setActiveUnit(unitId) {
    state.activeUnit = unitId;
    save();
  }

  function exportCode() {
    const bytes = new TextEncoder().encode(JSON.stringify(state));
    let bin = "";
    bytes.forEach((b) => { bin += String.fromCharCode(b); });
    return "FD1:" + btoa(bin).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
  }

  function importCode(code) {
    const trimmed = (code || "").trim();
    if (!trimmed.startsWith("FD1:")) throw new Error("Mã không hợp lệ (bắt đầu bằng FD1:).");
    let b64 = trimmed.slice(4).replace(/-/g, "+").replace(/_/g, "/");
    while (b64.length % 4) b64 += "=";
    const bin = atob(b64);
    const bytes = Uint8Array.from(bin, (c) => c.charCodeAt(0));
    const parsed = JSON.parse(new TextDecoder().decode(bytes));
    if (!parsed || typeof parsed !== "object" || parsed.v !== 1) throw new Error("Dữ liệu sao lưu không tương thích.");
    state = { ...defaultState(), ...parsed, off: parsed.off || {} };
    save();
    return state;
  }

  function resetAll() {
    const keepTheme = state.theme;
    state = defaultState();
    state.theme = keepTheme;
    save();
  }

  return {
    get: () => state,
    todayStr,
    addDays,
    isOff,
    toggleOff,
    nextGoodInterval,
    formatInterval,
    gradeCard,
    cardStatus,
    isDue,
    deckClock,
    buildPlan,
    setUnitStep,
    getUnitSteps,
    markDialogue,
    toggleDialogueDone,
    markRoleplay,
    toggleRoleplayDone,
    addCustomWord,
    deleteCustomWord,
    setTheme,
    setSpeed,
    setActiveUnit,
    exportCode,
    importCode,
    resetAll
  };
})();
