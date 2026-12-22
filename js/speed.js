/* Gully Cricket PWA — Bowling Speed Meter with Animated SVG Needle Gauge */
window.GCSpeed = (function () {
  const { esc, showToast, getSharedVideo, setSharedVideo, reducedMotion, showModal } = window.GCApp;

  let releaseFrame = null;
  let arrivalFrame = null;
  let zoomState = null;
  let playbackRate = 0.25;
  let lastResult = null;
  let rafId = null;

  function clamp(v, lo, hi) {
    return Math.max(lo, Math.min(hi, v));
  }

  function classifySpeed(kmh) {
    if (kmh >= 140) return { label: "Express Pace!", color: "#FF4D4D" };
    if (kmh >= 120) return { label: "Fast Bowler", color: "#FF8A34" };
    if (kmh >= 100) return { label: "Medium-Fast", color: "#FFC928" };
    if (kmh >= 80) return { label: "Medium Pace", color: "#2ECC71" };
    return { label: "Spinner / Slow", color: "#2D9CFF" };
  }

  function gaugeSVG(maxScale, unit) {
    // Semi-circular arc from -120deg to +120deg around (160, 148) radius 106
    const cx = 160, cy = 146, r = 104;
    const polar = (deg) => {
      const rad = (deg - 90) * Math.PI / 180;
      return { x: cx + r * Math.cos(rad), y: cy + r * Math.sin(rad) };
    };
    const arcPath = (a1, a2) => {
      const p1 = polar(a1), p2 = polar(a2);
      const large = Math.abs(a2 - a1) > 180 ? 1 : 0;
      return `M ${p1.x.toFixed(1)} ${p1.y.toFixed(1)} A ${r} ${r} 0 ${large} 1 ${p2.x.toFixed(1)} ${p2.y.toFixed(1)}`;
    };

    const ticks = [];
    for (let i = 0; i <= 8; i++) {
      const val = Math.round((maxScale / 8) * i);
      const ang = -120 + (240 / 8) * i;
      const rad = (ang - 90) * Math.PI / 180;
      const x1 = cx + 86 * Math.cos(rad), y1 = cy + 86 * Math.sin(rad);
      const x2 = cx + 99 * Math.cos(rad), y2 = cy + 99 * Math.sin(rad);
      const tx = cx + 68 * Math.cos(rad), ty = cy + 68 * Math.sin(rad);
      ticks.push(`<line x1="${x1.toFixed(1)}" y1="${y1.toFixed(1)}" x2="${x2.toFixed(1)}" y2="${y2.toFixed(1)}" stroke="#CBE6DA" stroke-width="${i % 2 === 0 ? 4 : 2.5}" stroke-linecap="round"/>`);
      if (i % 2 === 0) {
        ticks.push(`<text x="${tx.toFixed(1)}" y="${(ty + 5).toFixed(1)}" text-anchor="middle" fill="#CBE6DA" font-size="13" font-weight="800">${val}</text>`);
      }
    }

    return `
      <svg viewBox="0 0 320 206" class="speed-svg" aria-label="Speedometer gauge">
        <path d="${arcPath(-120, 120)}" fill="none" stroke="#0B3D2E" stroke-width="22" stroke-linecap="round"/>
        <path d="${arcPath(-120, -40)}" fill="none" stroke="#2D9CFF" stroke-width="18" stroke-linecap="round"/>
        <path d="${arcPath(-40, 20)}" fill="none" stroke="#2ECC71" stroke-width="18"/>
        <path d="${arcPath(20, 72)}" fill="none" stroke="#FFC928" stroke-width="18"/>
        <path d="${arcPath(72, 120)}" fill="none" stroke="#FF4D4D" stroke-width="18" stroke-linecap="round"/>
        ${ticks.join("")}
        <g id="sp-needle" transform="rotate(-120 ${cx} ${cy})">
          <polygon points="${cx - 6},${cy + 12} ${cx + 6},${cy + 12} ${cx},${cy - 88}" fill="#FFFFFF" stroke="#072A20" stroke-width="2"/>
        </g>
        <circle cx="${cx}" cy="${cy}" r="14" fill="#FFC928" stroke="#072A20" stroke-width="4"/>
        <circle cx="${cx}" cy="${cy}" r="5" fill="#072A20"/>
        <text x="${cx}" y="192" text-anchor="middle" fill="#CBE6DA" font-size="14" font-weight="900" letter-spacing="1">${unit === "mph" ? "MILES / HOUR" : "KM / HOUR"}</text>
      </svg>
    `;
  }

  function showSpeedResultModal(result) {
    if (rafId) cancelAnimationFrame(rafId);
    const settings = window.GCStorage.getSettings();
    const isMph = settings.unit === "mph";
    const maxScale = isMph ? 100 : 160;
    const primaryTarget = isMph ? result.mph : result.kmh;
    const cls = classifySpeed(result.kmh);

    const recentBowlers = window.GCStorage.getRecentBowlers();
    const activeMatch = window.GCStorage.getActiveMatch();
    const defaultBowler =
      (activeMatch && activeMatch.innings && activeMatch.innings[activeMatch.currentInnings].bowler) ||
      recentBowlers[0] ||
      "";

    showModal(
      `
        <div class="speed-gauge-card" style="padding:14px 12px;">
          ${gaugeSVG(maxScale, settings.unit)}
          <div class="speed-big tabular" id="sp-count-main">0.0 ${isMph ? "mph" : "km/h"}</div>
          <div class="speed-alt tabular" id="sp-count-alt">${isMph ? result.kmh.toFixed(1) + " km/h" : result.mph.toFixed(1) + " mph"}</div>
          <div class="speed-label" style="background:${cls.color};">${esc(cls.label)}</div>
          <div class="muted tabular" style="margin-top:10px;font-size:0.8rem;">
            ${result.distance.toFixed(1)} m &divide; (${result.framesBetween} frames / ${result.realFps} fps) = ${result.timeSec.toFixed(3)} s
          </div>
        </div>

        <div class="field" style="margin-bottom:0;">
          <label for="sp-bowler-name">Save Best Speed for Bowler</label>
          <input class="input" id="sp-bowler-name" type="text" maxlength="32" value="${esc(defaultBowler)}" placeholder="Enter bowler name">
          ${recentBowlers.length ? `
            <div class="row-wrap" style="margin-top:6px;">
              ${recentBowlers.slice(0, 5).map((n) => `<button class="chip" type="button" data-sp-pick="${esc(n)}">${esc(n)}</button>`).join("")}
            </div>
          ` : ""}
        </div>

        <div class="grid-2">
          <button class="btn btn-dark" type="button" id="sp-close">Close</button>
          <button class="btn btn-yellow" type="button" id="sp-save-btn">
            ${window.GCIcons.get("trophy")}
            <span>Save Speed</span>
          </button>
        </div>
      `,
      (root, close) => {
        const needle = root.querySelector("#sp-needle");
        const mainEl = root.querySelector("#sp-count-main");
        const altEl = root.querySelector("#sp-count-alt");
        const nameInput = root.querySelector("#sp-bowler-name");

        root.querySelectorAll("[data-sp-pick]").forEach((btn) => {
          btn.addEventListener("click", () => { nameInput.value = btn.getAttribute("data-sp-pick"); });
        });

        root.querySelector("#sp-close").addEventListener("click", () => {
          if (rafId) cancelAnimationFrame(rafId);
          close();
        });

        root.querySelector("#sp-save-btn").addEventListener("click", () => {
          const name = nameInput.value.trim();
          if (!name) {
            showToast("Enter a bowler name first");
            nameInput.focus();
            return;
          }
          const saved = window.GCStorage.saveBowlerSpeed({
            name,
            kmh: result.kmh,
            mph: result.mph,
            distance: result.distance,
            realFps: result.realFps,
            fileFps: result.fileFps,
            framesBetween: result.framesBetween,
            timeSec: result.timeSec,
            date: new Date().toISOString()
          });
          window.GCAudio.victory();
          showToast(saved.isNewBest ? "New personal best for " + saved.name + "!" : "Saved! (" + saved.name + " keeps faster best)");
          close();
        });

        // Animate needle sweep & counter
        const targetAngle = -120 + clamp(primaryTarget / maxScale, 0, 1) * 240;
        const duration = reducedMotion() ? 10 : 1200;
        const startTime = performance.now();
        window.GCAudio.speedChime();

        const tick = (now) => {
          const p = Math.min(1, (now - startTime) / duration);
          // Ease out cubic
          const ease = 1 - Math.pow(1 - p, 3);
          const curMain = primaryTarget * ease;
          const curAlt = (isMph ? result.kmh : result.mph) * ease;
          const ang = -120 + (targetAngle + 120) * ease;
          if (needle) needle.setAttribute("transform", `rotate(${ang.toFixed(2)} 160 146)`);
          if (mainEl) mainEl.textContent = curMain.toFixed(1) + (isMph ? " mph" : " km/h");
          if (altEl) altEl.textContent = curAlt.toFixed(1) + (isMph ? " km/h" : " mph");
          if (p < 1) rafId = requestAnimationFrame(tick);
        };
        rafId = requestAnimationFrame(tick);
      }
    );
  }

  function renderSpeed() {
    const el = document.getElementById("view-speed");
    if (!el) return;
    const settings = window.GCStorage.getSettings();
    const shared = getSharedVideo();
    const fileFps = shared.meta.fileFps || settings.fileFps || 30;
    const realFps = shared.meta.realFps || settings.realFps || 120;
    const distance = Number(settings.defaultDistance) || 18.9;
    releaseFrame = null;
    arrivalFrame = null;

    el.innerHTML = `
      <div class="topbar">
        <button class="icon-btn" type="button" data-nav="home" aria-label="Home">
          ${window.GCIcons.get("back")}
        </button>
        <h1 class="topbar-title">Speed Meter</h1>
        <button class="icon-btn" type="button" data-nav="history" aria-label="Leaderboard">
          ${window.GCIcons.get("trophy")}
        </button>
      </div>

      <div class="orient-banner">
        <span style="width:24px;height:24px;flex-shrink:0;">${window.GCIcons.get("rotate")}</span>
        <span>Rotate sideways for easier frame marking.</span>
      </div>

      <div class="stage-layout">
        <div>
          <div class="media-frame" id="sp-frame">
            <div class="media-zoom-wrap" id="sp-zoom-wrap">
              <video id="sp-video" playsinline webkit-playsinline muted preload="auto" class="${shared.url ? "" : "hidden"}"></video>
            </div>
            <div class="zoom-hud">
              <button class="hud-pill" type="button" id="sp-z-out">-</button>
              <span class="hud-pill tabular" id="sp-z-val">1.0x</span>
              <button class="hud-pill" type="button" id="sp-z-in">+</button>
              <button class="hud-pill" type="button" id="sp-z-reset">Reset</button>
            </div>
            <div id="sp-empty" class="media-empty ${shared.url ? "hidden" : ""}">
              ${window.GCIcons.get("speedMeter")}
              <div style="font-weight:900;font-size:1.05rem;">Import a Bowling Video</div>
              <div class="muted" style="max-width:320px;">Pick a slow-motion clip from your phone (or send one from Umpire Review).</div>
              <label class="btn btn-blue btn-sm" style="cursor:pointer;">
                ${window.GCIcons.get("upload")}
                <span>Import Video</span>
                <input type="file" accept="video/*" id="sp-file-input" class="sr-only">
              </label>
            </div>
          </div>

          <div id="sp-timeline" class="${shared.url ? "" : "hidden"}" style="margin-top:8px;">
            <input type="range" min="0" max="1000" value="0" class="frame-scrubber" id="sp-scrub" aria-label="Speed video timeline">
            <div class="frame-readout tabular">
              <span>Current Frame: <strong id="sp-cur-frame">0</strong> / <span id="sp-tot-frame">0</span></span>
              <span>Release: <strong id="sp-rel-read">--</strong></span>
              <span>Arrival: <strong id="sp-arr-read">--</strong></span>
            </div>
          </div>
        </div>

        <div class="controls-rail">
          <div class="step-row">
            <button class="btn btn-dark" type="button" id="sp-m5">-5f</button>
            <button class="btn btn-dark" type="button" id="sp-m1" aria-label="Previous frame">${window.GCIcons.get("stepBack")}</button>
            <button class="btn btn-yellow" type="button" id="sp-play" aria-label="Play or pause">${window.GCIcons.get("play")}</button>
            <button class="btn btn-dark" type="button" id="sp-p1" aria-label="Next frame">${window.GCIcons.get("stepFwd")}</button>
            <button class="btn btn-dark" type="button" id="sp-p5">+5f</button>
          </div>

          <div class="grid-2">
            <button class="btn btn-blue" type="button" id="sp-mark-rel">
              <span>Mark Release</span>
            </button>
            <button class="btn btn-red" type="button" id="sp-mark-arr">
              <span>Mark Arrival</span>
            </button>
          </div>

          <div class="card" style="padding:10px 12px;">
            <div class="grid-3">
              <div class="field" style="margin-bottom:0;">
                <label for="sp-dist">Dist (m)</label>
                <input class="input tabular" id="sp-dist" type="number" step="0.1" min="1" max="40" value="${distance}" style="min-height:44px;">
              </div>
              <div class="field" style="margin-bottom:0;">
                <label for="sp-file-fps">File FPS</label>
                <input class="input tabular" id="sp-file-fps" type="number" min="1" max="1000" value="${fileFps}" style="min-height:44px;">
              </div>
              <div class="field" style="margin-bottom:0;">
                <label for="sp-real-fps">Real FPS</label>
                <input class="input tabular" id="sp-real-fps" type="number" min="1" max="2000" value="${realFps}" style="min-height:44px;">
              </div>
            </div>
            <div class="row-wrap" style="margin-top:8px;">
              <span class="muted" style="font-size:0.75rem;">Presets:</span>
              <button class="chip" style="min-height:30px;padding:3px 9px;font-size:0.75rem;" type="button" data-dist="18.9">18.9m</button>
              <button class="chip" style="min-height:30px;padding:3px 9px;font-size:0.75rem;" type="button" data-dist="17.7">17.7m</button>
              <button class="chip" style="min-height:30px;padding:3px 9px;font-size:0.75rem;" type="button" data-dist="15.0">15.0m</button>
              <button class="chip" style="min-height:30px;padding:3px 9px;font-size:0.75rem;" type="button" data-dist="12.0">12.0m</button>
            </div>
            <div id="sp-live-math" class="hint-box tabular" style="margin-top:8px;padding:8px 10px;font-size:0.82rem;">
              Mark both frames to compute: Time = frames / Real Capture FPS
            </div>
          </div>

          <div class="grid-2">
            <label class="btn btn-dark btn-sm" style="cursor:pointer;">
              ${window.GCIcons.get("upload")}
              <span>Change Clip</span>
              <input type="file" accept="video/*" id="sp-file-input-2" class="sr-only">
            </label>
            <button class="btn btn-dark btn-sm" type="button" id="sp-clear-marks">Clear Marks</button>
          </div>

          <button class="btn btn-orange btn-lg btn-full" type="button" id="sp-calc">
            ${window.GCIcons.get("speedMeter")}
            <span>Measure Speed</span>
          </button>
        </div>
      </div>
    `;

    const frame = el.querySelector("#sp-frame");
    const zoomWrap = el.querySelector("#sp-zoom-wrap");
    const video = el.querySelector("#sp-video");
    const empty = el.querySelector("#sp-empty");
    const timeline = el.querySelector("#sp-timeline");
    const scrub = el.querySelector("#sp-scrub");
    const playBtn = el.querySelector("#sp-play");
    const mathBox = el.querySelector("#sp-live-math");

    zoomState = window.GCReview.attachZoomPan(frame, zoomWrap, (s) => {
      el.querySelector("#sp-z-val").textContent = s.toFixed(1) + "x";
    });
    el.querySelector("#sp-z-in").addEventListener("click", () => zoomState.zoomIn());
    el.querySelector("#sp-z-out").addEventListener("click", () => zoomState.zoomOut());
    el.querySelector("#sp-z-reset").addEventListener("click", () => zoomState.reset());

    const getFileFps = () => Math.max(1, Number(el.querySelector("#sp-file-fps").value) || 30);
    const getRealFps = () => Math.max(1, Number(el.querySelector("#sp-real-fps").value) || 120);
    const getDist = () => Math.max(0.5, Number(el.querySelector("#sp-dist").value) || 18.9);
    const currentFrame = () => Math.round((video.currentTime || 0) * getFileFps());

    const updateMath = () => {
      const f = currentFrame();
      const tot = Math.round((video.duration || 0) * getFileFps());
      el.querySelector("#sp-cur-frame").textContent = f;
      el.querySelector("#sp-tot-frame").textContent = tot;
      el.querySelector("#sp-rel-read").textContent = releaseFrame != null ? releaseFrame : "--";
      el.querySelector("#sp-arr-read").textContent = arrivalFrame != null ? arrivalFrame : "--";
      if (video.duration > 0) scrub.value = Math.round((video.currentTime / video.duration) * 1000);

      if (releaseFrame != null && arrivalFrame != null) {
        const diff = Math.abs(arrivalFrame - releaseFrame);
        const rf = getRealFps();
        const dist = getDist();
        if (diff === 0) {
          mathBox.textContent = "Release and Arrival are on the same frame. Step forward and re-mark.";
          lastResult = null;
          return;
        }
        const timeSec = diff / rf;
        const speedMs = dist / timeSec;
        const kmh = speedMs * 3.6;
        const mph = speedMs * 2.23693629;
        lastResult = {
          framesBetween: diff,
          timeSec,
          kmh,
          mph,
          distance: dist,
          fileFps: getFileFps(),
          realFps: rf
        };
        mathBox.innerHTML = `<strong>${diff} frames</strong> / ${rf} fps = <strong>${timeSec.toFixed(3)}s</strong> &rarr; <strong>${kmh.toFixed(1)} km/h</strong> (${mph.toFixed(1)} mph)`;
      } else {
        lastResult = null;
        mathBox.textContent = "Mark both frames to compute: Time = frames / Real Capture FPS";
      }
    };

    if (shared.url) {
      video.src = shared.url;
      video.playbackRate = playbackRate;
    }

    video.addEventListener("loadedmetadata", updateMath);
    video.addEventListener("timeupdate", updateMath);
    video.addEventListener("seeked", updateMath);
    video.addEventListener("play", () => { playBtn.innerHTML = window.GCIcons.get("pause"); });
    video.addEventListener("pause", () => { playBtn.innerHTML = window.GCIcons.get("play"); });

    scrub.addEventListener("input", () => {
      if (!video.duration) return;
      video.pause();
      video.currentTime = (Number(scrub.value) / 1000) * video.duration;
      updateMath();
    });

    const loadFile = (file) => {
      if (!file) return;
      const url = URL.createObjectURL(file);
      setSharedVideo(url, { name: file.name, fileFps: getFileFps(), realFps: getRealFps() });
      video.src = url;
      video.playbackRate = playbackRate;
      video.classList.remove("hidden");
      empty.classList.add("hidden");
      timeline.classList.remove("hidden");
      releaseFrame = null;
      arrivalFrame = null;
      lastResult = null;
      if (zoomState) zoomState.reset();
      updateMath();
      showToast("Video loaded! Mark Release & Arrival.");
    };
    el.querySelector("#sp-file-input").addEventListener("change", (e) => loadFile(e.target.files[0]));
    el.querySelector("#sp-file-input-2").addEventListener("change", (e) => loadFile(e.target.files[0]));

    const step = (delta) => {
      if (!video.src) { showToast("Import a video first"); return; }
      video.pause();
      video.currentTime = clamp((video.currentTime || 0) + delta / getFileFps(), 0, video.duration || 0);
      updateMath();
    };
    el.querySelector("#sp-m5").addEventListener("click", () => step(-5));
    el.querySelector("#sp-m1").addEventListener("click", () => step(-1));
    el.querySelector("#sp-p1").addEventListener("click", () => step(1));
    el.querySelector("#sp-p5").addEventListener("click", () => step(5));

    playBtn.addEventListener("click", () => {
      if (!video.src) { showToast("Import a video first"); return; }
      if (video.paused) {
        video.playbackRate = playbackRate;
        video.play().catch(() => {});
      } else {
        video.pause();
      }
    });

    el.querySelector("#sp-mark-rel").addEventListener("click", () => {
      if (!video.src) { showToast("Import a video first"); return; }
      video.pause();
      releaseFrame = currentFrame();
      updateMath();
      showToast("Release marked at frame " + releaseFrame);
    });

    el.querySelector("#sp-mark-arr").addEventListener("click", () => {
      if (!video.src) { showToast("Import a video first"); return; }
      video.pause();
      arrivalFrame = currentFrame();
      updateMath();
      showToast("Arrival marked at frame " + arrivalFrame);
    });

    el.querySelector("#sp-clear-marks").addEventListener("click", () => {
      releaseFrame = null;
      arrivalFrame = null;
      lastResult = null;
      updateMath();
    });

    el.querySelectorAll("[data-dist]").forEach((chip) => {
      chip.addEventListener("click", () => {
        el.querySelector("#sp-dist").value = chip.getAttribute("data-dist");
        updateMath();
      });
    });

    el.querySelector("#sp-dist").addEventListener("input", () => {
      window.GCStorage.updateSettings({ defaultDistance: getDist() });
      updateMath();
    });
    el.querySelector("#sp-file-fps").addEventListener("change", () => {
      window.GCStorage.updateSettings({ fileFps: getFileFps() });
      updateMath();
    });
    el.querySelector("#sp-real-fps").addEventListener("change", () => {
      window.GCStorage.updateSettings({ realFps: getRealFps() });
      updateMath();
    });

    el.querySelector("#sp-calc").addEventListener("click", () => {
      updateMath();
      if (!lastResult) {
        showToast("Mark both Release and Arrival frames first");
        return;
      }
      showSpeedResultModal(lastResult);
    });
  }

  function cleanup() {
    if (rafId) cancelAnimationFrame(rafId);
  }

  window.GCApp.registerView("speed", { onShow: renderSpeed, onLeave: cleanup });

  return { renderSpeed, classifySpeed };
})();
