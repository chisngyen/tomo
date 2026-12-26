/* Lightweight audio controller for single clips + synchronized dialogue playback */
window.FDAudio = (() => {
  const clipPlayer = new Audio();
  clipPlayer.preload = "auto";
  let activeClipUrl = "";
  let onClipState = null;
  let clipResolve = null;

  function settleClip(completed) {
    if (clipResolve) {
      const r = clipResolve;
      clipResolve = null;
      r(completed);
    }
  }

  function speakFallback(text) {
    if (!("speechSynthesis" in window) || !text) return;
    try {
      window.speechSynthesis.cancel();
      const u = new SpeechSynthesisUtterance(text);
      u.lang = "en-US";
      u.rate = 0.92;
      window.speechSynthesis.speak(u);
    } catch {
      /* ignore */
    }
  }

  function stopClip() {
    settleClip(false);
    try {
      clipPlayer.pause();
      clipPlayer.currentTime = 0;
    } catch {
      /* ignore */
    }
    activeClipUrl = "";
    if (onClipState) onClipState(null);
  }

  function playClip(url, fallbackText = "", rate = 1) {
    settleClip(false);
    if (!url) {
      speakFallback(fallbackText);
      return;
    }
    try {
      if (activeClipUrl !== url) {
        clipPlayer.src = url;
        activeClipUrl = url;
      } else {
        clipPlayer.currentTime = 0;
      }
      clipPlayer.playbackRate = rate;
      if (onClipState) onClipState(url);
      const p = clipPlayer.play();
      if (p && p.catch) {
        p.catch(() => {
          if (onClipState) onClipState(null);
          speakFallback(fallbackText);
        });
      }
    } catch {
      speakFallback(fallbackText);
    }
  }

  function playClipAsync(url, fallbackText = "", rate = 1) {
    settleClip(false);
    if (!url) {
      speakFallback(fallbackText);
      return Promise.resolve(true);
    }
    return new Promise((resolve) => {
      clipResolve = resolve;
      try {
        if (activeClipUrl !== url) {
          clipPlayer.src = url;
          activeClipUrl = url;
        } else {
          clipPlayer.currentTime = 0;
        }
        clipPlayer.playbackRate = rate;
        if (onClipState) onClipState(url);
        const p = clipPlayer.play();
        if (p && p.catch) {
          p.catch(() => {
            if (onClipState) onClipState(null);
            settleClip(false);
          });
        }
      } catch {
        settleClip(false);
      }
    });
  }

  clipPlayer.addEventListener("ended", () => {
    if (onClipState) onClipState(null);
    settleClip(true);
  });

  clipPlayer.addEventListener("error", () => {
    if (onClipState) onClipState(null);
    settleClip(false);
  });

  function setClipListener(fn) {
    onClipState = fn;
  }

  function createDialogueController() {
    const el = new Audio();
    el.preload = "metadata";
    let lines = [];
    let loopIndex = -1;
    let rafId = 0;
    let onTick = null;

    function stopRaf() {
      if (rafId) {
        cancelAnimationFrame(rafId);
        rafId = 0;
      }
    }

    function activeLineIndex(t) {
      if (!lines.length) return -1;
      let idx = 0;
      for (let i = 0; i < lines.length; i += 1) {
        if (lines[i].s <= t + 0.04) idx = i;
      }
      return idx;
    }

    function step() {
      if (loopIndex >= 0 && lines[loopIndex] && !el.paused) {
        const cur = lines[loopIndex];
        const next = lines[loopIndex + 1];
        const endAt = Math.min(cur.e + 0.14, next ? next.s - 0.05 : cur.e + 0.2);
        if (el.currentTime >= endAt || el.currentTime < cur.s - 0.1) {
          el.currentTime = cur.s + 0.01;
        }
      }
      if (onTick) {
        onTick({
          time: el.currentTime || 0,
          duration: el.duration || 0,
          paused: el.paused,
          index: activeLineIndex(el.currentTime || 0),
          loopIndex
        });
      }
      if (!el.paused) {
        rafId = requestAnimationFrame(step);
      }
    }

    el.addEventListener("play", () => {
      stopClip();
      stopRaf();
      step();
    });
    el.addEventListener("pause", () => {
      stopRaf();
      if (onTick) {
        onTick({
          time: el.currentTime || 0,
          duration: el.duration || 0,
          paused: true,
          index: activeLineIndex(el.currentTime || 0),
          loopIndex
        });
      }
    });
    el.addEventListener("ended", () => {
      stopRaf();
      loopIndex = -1;
      if (onTick) {
        onTick({
          time: el.duration || 0,
          duration: el.duration || 0,
          paused: true,
          index: lines.length - 1,
          loopIndex: -1
        });
      }
    });

    return {
      load(url, dialogueLines, speed, tickCb) {
        stopRaf();
        el.pause();
        lines = dialogueLines || [];
        loopIndex = -1;
        onTick = tickCb;
        el.src = url;
        el.playbackRate = speed || 1;
        el.defaultPlaybackRate = speed || 1;
        el.load();
      },
      toggle() {
        if (el.paused) {
          el.play().catch(() => {});
        } else {
          el.pause();
        }
      },
      pause() {
        el.pause();
      },
      seek(sec, playNow = true) {
        if (!Number.isFinite(sec)) return;
        const clamped = Math.max(0, sec);
        const go = () => {
          el.currentTime = clamped;
          if (playNow) el.play().catch(() => {});
          else if (onTick) {
            onTick({
              time: clamped,
              duration: el.duration || 0,
              paused: el.paused,
              index: activeLineIndex(clamped),
              loopIndex
            });
          }
        };
        if (el.readyState >= 1) go();
        else {
          el.addEventListener("loadedmetadata", go, { once: true });
          if (playNow) el.play().catch(() => {});
        }
      },
      playLine(idx) {
        if (!lines[idx]) return;
        if (loopIndex >= 0) loopIndex = idx;
        this.seek(lines[idx].s + 0.01, true);
      },
      jumpLine(delta) {
        if (!lines.length) return;
        const cur = activeLineIndex(el.currentTime || 0);
        const next = Math.max(0, Math.min(lines.length - 1, cur + delta));
        if (loopIndex >= 0) loopIndex = next;
        this.seek(lines[next].s + 0.01, !el.paused);
      },
      toggleLoop() {
        const cur = activeLineIndex(el.currentTime || 0);
        loopIndex = loopIndex >= 0 ? -1 : Math.max(0, cur);
        if (onTick) {
          onTick({
            time: el.currentTime || 0,
            duration: el.duration || 0,
            paused: el.paused,
            index: cur,
            loopIndex
          });
        }
        return loopIndex;
      },
      setSpeed(speed) {
        el.playbackRate = speed;
        el.defaultPlaybackRate = speed;
      },
      destroy() {
        stopRaf();
        el.pause();
        el.removeAttribute("src");
        onTick = null;
      }
    };
  }

  return {
    playClip,
    playClipAsync,
    stopClip,
    speakFallback,
    setClipListener,
    createDialogueController
  };
})();
