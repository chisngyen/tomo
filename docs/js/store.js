/* Local persistence, lightweight spaced-repetition (SM-2 style), and backup code */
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

  function defaultState() {
    return {
      v: 1,
      theme: "light",
      speed: 1,
      activeUnit: "u01",
      srs: {},          // id -> { ivl, due, lapses, reps, seen }
      steps: {},        // unitId -> { vocab: bool, colloc: bool, listen: bool, roleplay: bool }
      dialogDone: {},   // dialogueId -> { score, total }
      roleDone: {},     // roleplayId -> bool
      days: [],         // sorted YYYY-MM-DD dates with activity
      myWords: []       // [{ id, w, vi, note, created }]
    };
  }

  function load() {
    try {
      const raw = localStorage.getItem(KEY);
      if (!raw) return defaultState();
      const parsed = JSON.parse(raw);
      return { ...defaultState(), ...parsed };
    } catch {
      return defaultState();
    }
  }

  let state = load();

  function save() {
    try {
      localStorage.setItem(KEY, JSON.stringify(state));
    } catch {
      /* ignore quota errors */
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

  function getStreak() {
    if (!state.days.length) return 0;
    const set = new Set(state.days);
    let cur = todayStr();
    if (!set.has(cur)) {
      const yest = addDays(cur, -1);
      if (!set.has(yest)) return 0;
      cur = yest;
    }
    let count = 0;
    while (set.has(cur)) {
      count += 1;
      cur = addDays(cur, -1);
    }
    return count;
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
      const curIvl = prev.ivl || 0;
      let nextIvl = INTERVALS[0];
      for (const step of INTERVALS) {
        if (step > curIvl) {
          nextIvl = step;
          break;
        }
        nextIvl = INTERVALS[INTERVALS.length - 1];
      }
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
    const rec = state.srs[id];
    if (!rec) return "new";
    const t = todayStr();
    if ((rec.ivl || 0) === 0 || rec.due <= t) return "due";
    if (rec.ivl >= 7) return "solid";
    return "learning";
  }

  function isDue(id) {
    const rec = state.srs[id];
    if (!rec) return false;
    return (rec.ivl || 0) === 0 || rec.due <= todayStr();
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

  function isUnitDone(unitId) {
    const s = getUnitSteps(unitId);
    return !!(s.vocab && s.colloc && s.listen && s.roleplay);
  }

  function markDialogue(dialogueId, unitId, score, total, unitDialogues) {
    touchDay();
    const prev = state.dialogDone[dialogueId];
    if (!prev || score >= prev.score) {
      state.dialogDone[dialogueId] = { score, total };
    }
    const allDone = unitDialogues.every((d) => !!state.dialogDone[d.id]);
    if (allDone) setUnitStep(unitId, "listen", true);
    else save();
  }

  function markRoleplay(roleId, unitId, unitRoleplays) {
    touchDay();
    state.roleDone[roleId] = true;
    const allDone = unitRoleplays.every((r) => !!state.roleDone[r.id]);
    if (allDone) setUnitStep(unitId, "roleplay", true);
    else save();
  }

  function addCustomWord(w, vi, note) {
    touchDay();
    const id = `my-${Date.now().toString(36)}`;
    const item = {
      id,
      w: w.trim(),
      vi: vi.trim(),
      note: (note || "").trim(),
      created: todayStr()
    };
    state.myWords.unshift(item);
    // Queue immediately for review
    state.srs[id] = { ivl: 0, due: todayStr(), lapses: 0, reps: 0, seen: todayStr() };
    save();
    return item;
  }

  function deleteCustomWord(id) {
    state.myWords = state.myWords.filter((x) => x.id !== id);
    delete state.srs[id];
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
    const json = JSON.stringify(state);
    const bytes = new TextEncoder().encode(json);
    let bin = "";
    bytes.forEach((b) => { bin += String.fromCharCode(b); });
    return "FD1:" + btoa(bin).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
  }

  function importCode(code) {
    const trimmed = (code || "").trim();
    if (!trimmed.startsWith("FD1:")) {
      throw new Error("Mã không hợp lệ (cần bắt đầu bằng FD1:).");
    }
    let b64 = trimmed.slice(4).replace(/-/g, "+").replace(/_/g, "/");
    while (b64.length % 4) b64 += "=";
    const bin = atob(b64);
    const bytes = Uint8Array.from(bin, (c) => c.charCodeAt(0));
    const parsed = JSON.parse(new TextDecoder().decode(bytes));
    if (!parsed || typeof parsed !== "object" || parsed.v !== 1) {
      throw new Error("Dữ liệu sao lưu không tương thích.");
    }
    state = { ...defaultState(), ...parsed };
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
    getStreak,
    gradeCard,
    cardStatus,
    isDue,
    setUnitStep,
    getUnitSteps,
    isUnitDone,
    markDialogue,
    markRoleplay,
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
