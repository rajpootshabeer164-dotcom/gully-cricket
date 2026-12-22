/* Gully Cricket PWA — Offline Web Audio API Sound Effects */
window.GCAudio = (function () {
  let ctx = null;

  function enabled() {
    return !!(window.GCStorage && window.GCStorage.getSettings().sound);
  }

  function ensureCtx() {
    if (!enabled()) return null;
    try {
      if (!ctx) {
        const AC = window.AudioContext || window.webkitAudioContext;
        if (!AC) return null;
        ctx = new AC();
      }
      if (ctx.state === "suspended") ctx.resume().catch(() => {});
      return ctx;
    } catch (e) {
      return null;
    }
  }

  function tone(freq, dur, type, gainVal, delay, endFreq) {
    const c = ensureCtx();
    if (!c) return;
    const t0 = c.currentTime + (delay || 0);
    const osc = c.createOscillator();
    const g = c.createGain();
    osc.type = type || "triangle";
    osc.frequency.setValueAtTime(freq, t0);
    if (endFreq) osc.frequency.exponentialRampToValueAtTime(endFreq, t0 + dur);
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.linearRampToValueAtTime(gainVal || 0.14, t0 + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(g);
    g.connect(c.destination);
    osc.start(t0);
    osc.stop(t0 + dur + 0.02);
  }

  return {
    unlock() {
      ensureCtx();
    },
    tap() {
      tone(520, 0.06, "triangle", 0.07, 0, 360);
    },
    run(n) {
      if (n === 0) {
        tone(220, 0.08, "sine", 0.08, 0, 180);
      } else if (n === 4) {
        tone(440, 0.12, "triangle", 0.13, 0);
        tone(554, 0.12, "triangle", 0.13, 0.08);
        tone(659, 0.22, "triangle", 0.15, 0.16);
      } else if (n === 6) {
        tone(523, 0.12, "sawtooth", 0.09, 0);
        tone(659, 0.12, "triangle", 0.14, 0.07);
        tone(784, 0.14, "triangle", 0.15, 0.14);
        tone(1046, 0.30, "triangle", 0.16, 0.22);
      } else {
        tone(420 + n * 45, 0.11, "triangle", 0.11, 0, 520 + n * 50);
      }
    },
    wide() {
      tone(660, 0.11, "square", 0.07, 0);
      tone(520, 0.16, "square", 0.07, 0.12);
    },
    noBall() {
      tone(300, 0.13, "sawtooth", 0.08, 0, 220);
      tone(280, 0.20, "sawtooth", 0.08, 0.14, 180);
    },
    wicket() {
      tone(340, 0.09, "sawtooth", 0.12, 0, 110);
      tone(240, 0.16, "triangle", 0.13, 0.07, 75);
      tone(590, 0.06, "square", 0.05, 0.02, 260);
    },
    undo() {
      tone(460, 0.09, "sine", 0.09, 0, 280);
    },
    decision(type) {
      if (type === "OUT") {
        tone(220, 0.18, "sawtooth", 0.11, 0, 150);
        tone(175, 0.36, "sawtooth", 0.12, 0.16, 110);
      } else if (type === "NOT_OUT") {
        tone(440, 0.14, "triangle", 0.12, 0);
        tone(587, 0.14, "triangle", 0.13, 0.1);
        tone(880, 0.28, "triangle", 0.14, 0.2);
      } else if (type === "WIDE") {
        tone(523, 0.14, "square", 0.08, 0);
        tone(659, 0.22, "square", 0.08, 0.14);
      } else if (type === "NO_BALL") {
        tone(392, 0.14, "sawtooth", 0.09, 0);
        tone(294, 0.26, "sawtooth", 0.10, 0.14);
      }
    },
    speedChime() {
      tone(380, 0.09, "triangle", 0.1, 0, 620);
      tone(620, 0.12, "triangle", 0.12, 0.12, 840);
      tone(840, 0.25, "triangle", 0.14, 0.24);
    },
    victory() {
      tone(523, 0.14, "triangle", 0.13, 0);
      tone(659, 0.14, "triangle", 0.13, 0.12);
      tone(784, 0.16, "triangle", 0.14, 0.24);
      tone(1046, 0.38, "triangle", 0.16, 0.38);
    },
    recordStart() {
      tone(880, 0.09, "sine", 0.1, 0, 1100);
    },
    recordStop() {
      tone(700, 0.09, "sine", 0.1, 0, 440);
    }
  };
})();
