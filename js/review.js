/* Gully Cricket PWA — Calibration & Slow-Mo Umpire Review (100% On-Device) */
window.GCReview = (function () {
  const { esc, showToast, go, setSharedVideo, getSharedVideo, showDecision } = window.GCApp;

  const VW = 1000;
  const VH = 562.5;

  let calStream = null;
  let calUsingGrid = false;
  let calDraft = null;

  let revStream = null;
  let revRecorder = null;
  let revChunks = [];
  let revRecTimer = null;
  let revRecStart = 0;
  let revMode = "idle"; // idle | camera | playback
  let revPlaybackRate = 0.25;
  let revShowOverlay = true;
  let revZoomState = null;

  function stopStream(stream) {
    if (!stream) return null;
    try { stream.getTracks().forEach((t) => t.stop()); } catch (e) {}
    return null;
  }

  function cameraErrorMessage(err) {
    const name = (err && err.name) || "";
    if (name === "NotAllowedError" || name === "PermissionDeniedError") {
      return {
        title: "Camera Permission Denied",
        body: "Tap the tune/lock icon next to the address bar in Android Chrome, allow Camera access, then tap Retry."
      };
    }
    if (name === "NotFoundError" || name === "DevicesNotFoundError") {
      return {
        title: "No Camera Found",
        body: "This device did not report a usable camera. You can still import a video or use the reference grid."
      };
    }
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      return {
        title: "Camera Needs HTTPS",
        body: "Live camera requires HTTPS (like GitHub Pages) or localhost. You can import a video from your phone anytime."
      };
    }
    return {
      title: "Could Not Open Camera",
      body: (err && err.message) || "Please close other apps using the camera and try again."
    };
  }

  function clamp(v, lo, hi) {
    return Math.max(lo, Math.min(hi, v));
  }

  function buildOverlaySVG(cal, editable) {
    const px = (x) => (x * VW).toFixed(1);
    const py = (y) => (y * VH).toFixed(1);
    const mid = (l) => ({ x: (l.x1 + l.x2) / 2, y: (l.y1 + l.y2) / 2 });

    const cMid = mid(cal.crease);
    const lMid = mid(cal.wideLeft);
    const rMid = mid(cal.wideRight);

    const handle = (lineKey, pt, color, label) => {
      if (!editable) return "";
      return `
        <g class="cal-handle" data-line="${lineKey}" data-pt="${pt}">
          <circle cx="${px(pt === "mid" ? mid(cal[lineKey]).x : cal[lineKey][pt === "p1" ? "x1" : "x2"])}"
                  cy="${py(pt === "mid" ? mid(cal[lineKey]).y : cal[lineKey][pt === "p1" ? "y1" : "y2"])}"
                  r="28" fill="transparent"/>
          <circle cx="${px(pt === "mid" ? mid(cal[lineKey]).x : cal[lineKey][pt === "p1" ? "x1" : "x2"])}"
                  cy="${py(pt === "mid" ? mid(cal[lineKey]).y : cal[lineKey][pt === "p1" ? "y1" : "y2"])}"
                  r="13" fill="${color}" stroke="#072A20" stroke-width="4"/>
          ${pt === "mid" ? `<title>${label}</title>` : ""}
        </g>
      `;
    };

    const stumpX = ((cal.wideLeft.x2 + cal.wideRight.x2) / 2) * VW;
    const stumpY = cal.crease.y1 * VH;
    const stumpsGuide = cal.showStumpsGuide ? `
      <g opacity="0.72" pointer-events="none">
        <line x1="${(stumpX - 18).toFixed(1)}" y1="${(stumpY - 72).toFixed(1)}" x2="${(stumpX - 18).toFixed(1)}" y2="${(stumpY + 4).toFixed(1)}" stroke="#FFFFFF" stroke-width="3.5"/>
        <line x1="${stumpX.toFixed(1)}" y1="${(stumpY - 74).toFixed(1)}" x2="${stumpX.toFixed(1)}" y2="${(stumpY + 4).toFixed(1)}" stroke="#FFFFFF" stroke-width="3.5"/>
        <line x1="${(stumpX + 18).toFixed(1)}" y1="${(stumpY - 72).toFixed(1)}" x2="${(stumpX + 18).toFixed(1)}" y2="${(stumpY + 4).toFixed(1)}" stroke="#FFFFFF" stroke-width="3.5"/>
      </g>
    ` : "";

    return `
      ${stumpsGuide}
      <!-- Left Wide Line -->
      <line x1="${px(cal.wideLeft.x1)}" y1="${py(cal.wideLeft.y1)}" x2="${px(cal.wideLeft.x2)}" y2="${py(cal.wideLeft.y2)}" stroke="#072A20" stroke-width="10" stroke-linecap="round"/>
      <line x1="${px(cal.wideLeft.x1)}" y1="${py(cal.wideLeft.y1)}" x2="${px(cal.wideLeft.x2)}" y2="${py(cal.wideLeft.y2)}" stroke="#2D9CFF" stroke-width="5" stroke-dasharray="14 10" stroke-linecap="round"/>
      <text x="${px(lMid.x)}" y="${(lMid.y * VH - 14).toFixed(1)}" fill="#8FD0FF" class="cal-label">WIDE L</text>

      <!-- Right Wide Line -->
      <line x1="${px(cal.wideRight.x1)}" y1="${py(cal.wideRight.y1)}" x2="${px(cal.wideRight.x2)}" y2="${py(cal.wideRight.y2)}" stroke="#072A20" stroke-width="10" stroke-linecap="round"/>
      <line x1="${px(cal.wideRight.x1)}" y1="${py(cal.wideRight.y1)}" x2="${px(cal.wideRight.x2)}" y2="${py(cal.wideRight.y2)}" stroke="#2D9CFF" stroke-width="5" stroke-dasharray="14 10" stroke-linecap="round"/>
      <text x="${px(rMid.x)}" y="${(rMid.y * VH - 14).toFixed(1)}" fill="#8FD0FF" class="cal-label">WIDE R</text>

      <!-- Popping Crease Line -->
      <line x1="${px(cal.crease.x1)}" y1="${py(cal.crease.y1)}" x2="${px(cal.crease.x2)}" y2="${py(cal.crease.y2)}" stroke="#072A20" stroke-width="12" stroke-linecap="round"/>
      <line x1="${px(cal.crease.x1)}" y1="${py(cal.crease.y1)}" x2="${px(cal.crease.x2)}" y2="${py(cal.crease.y2)}" stroke="#FFC928" stroke-width="6" stroke-linecap="round"/>
      <text x="${px(cMid.x)}" y="${(cMid.y * VH + 26).toFixed(1)}" fill="#FFC928" class="cal-label">CREASE</text>

      ${handle("wideLeft", "p1", "#2D9CFF", "Drag top of left wide line")}
      ${handle("wideLeft", "mid", "#FFFFFF", "Move left wide line")}
      ${handle("wideLeft", "p2", "#2D9CFF", "Drag bottom of left wide line")}
      ${handle("wideRight", "p1", "#2D9CFF", "Drag top of right wide line")}
      ${handle("wideRight", "mid", "#FFFFFF", "Move right wide line")}
      ${handle("wideRight", "p2", "#2D9CFF", "Drag bottom of right wide line")}
      ${handle("crease", "p1", "#FFC928", "Drag left end of crease")}
      ${handle("crease", "mid", "#FFFFFF", "Move crease line")}
      ${handle("crease", "p2", "#FFC928", "Drag right end of crease")}
    `;
  }

  function bindOverlayDrag(svg, calRef, onUpdate) {
    let activeDrag = null;

    const toNorm = (clientX, clientY) => {
      const rect = svg.getBoundingClientRect();
      return {
        x: clamp((clientX - rect.left) / rect.width, 0.02, 0.98),
        y: clamp((clientY - rect.top) / rect.height, 0.02, 0.98)
      };
    };

    svg.addEventListener("pointerdown", (e) => {
      const g = e.target.closest(".cal-handle");
      if (!g) return;
      e.preventDefault();
      e.stopPropagation();
      const lineKey = g.getAttribute("data-line");
      const pt = g.getAttribute("data-pt");
      const start = toNorm(e.clientX, e.clientY);
      activeDrag = {
        lineKey,
        pt,
        start,
        orig: Object.assign({}, calRef[lineKey])
      };
      try { svg.setPointerCapture(e.pointerId); } catch (_) {}
    });

    svg.addEventListener("pointermove", (e) => {
      if (!activeDrag) return;
      e.preventDefault();
      const pos = toNorm(e.clientX, e.clientY);
      const line = calRef[activeDrag.lineKey];
      if (activeDrag.pt === "p1") {
        line.x1 = pos.x;
        line.y1 = pos.y;
      } else if (activeDrag.pt === "p2") {
        line.x2 = pos.x;
        line.y2 = pos.y;
      } else {
        const dx = pos.x - activeDrag.start.x;
        const dy = pos.y - activeDrag.start.y;
        line.x1 = clamp(activeDrag.orig.x1 + dx, 0.02, 0.98);
        line.y1 = clamp(activeDrag.orig.y1 + dy, 0.02, 0.98);
        line.x2 = clamp(activeDrag.orig.x2 + dx, 0.02, 0.98);
        line.y2 = clamp(activeDrag.orig.y2 + dy, 0.02, 0.98);
      }
      svg.innerHTML = buildOverlaySVG(calRef, true);
      if (onUpdate) onUpdate(calRef);
    });

    const endDrag = () => { activeDrag = null; };
    svg.addEventListener("pointerup", endDrag);
    svg.addEventListener("pointercancel", endDrag);
  }

  /* Reusable pinch-zoom + pan + mouse wheel controller */
  function attachZoomPan(frameEl, wrapEl, onScale) {
    const state = { scale: 1, tx: 0, ty: 0, pointers: new Map(), pinchStart: null };

    const apply = () => {
      const rect = frameEl.getBoundingClientRect();
      const maxX = Math.max(0, rect.width * (state.scale - 1));
      const maxY = Math.max(0, rect.height * (state.scale - 1));
      state.tx = clamp(state.tx, -maxX, 0);
      state.ty = clamp(state.ty, -maxY, 0);
      wrapEl.style.transform = `translate(${state.tx.toFixed(1)}px, ${state.ty.toFixed(1)}px) scale(${state.scale.toFixed(3)})`;
      if (onScale) onScale(state.scale);
    };

    const zoomAt = (newScale, cx, cy) => {
      const rect = frameEl.getBoundingClientRect();
      const prev = state.scale;
      const next = clamp(newScale, 1, 6);
      const px = (cx != null ? cx - rect.left : rect.width / 2);
      const py = (cy != null ? cy - rect.top : rect.height / 2);
      state.tx = px - ((px - state.tx) / prev) * next;
      state.ty = py - ((py - state.ty) / prev) * next;
      state.scale = next;
      apply();
    };

    const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
    const midPt = (a, b) => ({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 });

    frameEl.addEventListener("pointerdown", (e) => {
      if (e.target.closest(".cal-handle") || e.target.closest(".hud-pill")) return;
      state.pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (state.pointers.size === 2) {
        const pts = Array.from(state.pointers.values());
        state.pinchStart = { dist: dist(pts[0], pts[1]), scale: state.scale, mid: midPt(pts[0], pts[1]) };
      }
    });

    frameEl.addEventListener("pointermove", (e) => {
      if (!state.pointers.has(e.pointerId)) return;
      const prevPt = state.pointers.get(e.pointerId);
      const curPt = { x: e.clientX, y: e.clientY };
      state.pointers.set(e.pointerId, curPt);

      if (state.pointers.size === 2 && state.pinchStart) {
        e.preventDefault();
        const pts = Array.from(state.pointers.values());
        const d = dist(pts[0], pts[1]);
        const m = midPt(pts[0], pts[1]);
        if (state.pinchStart.dist > 10) {
          zoomAt(state.pinchStart.scale * (d / state.pinchStart.dist), m.x, m.y);
        }
      } else if (state.pointers.size === 1 && state.scale > 1) {
        e.preventDefault();
        state.tx += curPt.x - prevPt.x;
        state.ty += curPt.y - prevPt.y;
        apply();
      }
    });

    const release = (e) => {
      state.pointers.delete(e.pointerId);
      if (state.pointers.size < 2) state.pinchStart = null;
    };
    frameEl.addEventListener("pointerup", release);
    frameEl.addEventListener("pointercancel", release);

    frameEl.addEventListener("wheel", (e) => {
      e.preventDefault();
      zoomAt(state.scale * (e.deltaY < 0 ? 1.18 : 0.85), e.clientX, e.clientY);
    }, { passive: false });

    return {
      zoomIn: () => zoomAt(state.scale + 0.5),
      zoomOut: () => zoomAt(state.scale - 0.5),
      reset: () => { state.scale = 1; state.tx = 0; state.ty = 0; apply(); }
    };
  }

  /* ===================== 3. CALIBRATE SCREEN ===================== */
  function renderCalibrate() {
    const el = document.getElementById("view-calibrate");
    if (!el) return;
    calDraft = JSON.parse(JSON.stringify(window.GCStorage.getCalibration()));
    calUsingGrid = false;

    el.innerHTML = `
      <div class="topbar">
        <button class="icon-btn" type="button" data-nav="home" aria-label="Home">
          ${window.GCIcons.get("back")}
        </button>
        <h1 class="topbar-title">Calibrate Lines</h1>
        <button class="btn btn-yellow btn-sm" id="cal-save" type="button">
          ${window.GCIcons.get("check")}
          <span>Save</span>
        </button>
      </div>

      <div class="orient-banner">
        <span style="width:24px;height:24px;flex-shrink:0;">${window.GCIcons.get("rotate")}</span>
        <span>Rotate your phone sideways for the best pitch view.</span>
      </div>

      <div class="stage-layout">
        <div class="media-frame" id="cal-frame">
          <div id="cal-grid" class="ref-grid hidden"></div>
          <video id="cal-video" autoplay playsinline muted class="hidden"></video>
          <div id="cal-empty" class="media-empty">
            ${window.GCIcons.get("camera")}
            <div style="font-weight:900;font-size:1.05rem;" id="cal-err-title">Opening Camera...</div>
            <div class="muted" id="cal-err-body" style="max-width:340px;">Allow camera access to line up crease and wide marks on your real pitch.</div>
            <div class="row-wrap" style="justify-content:center;">
              <button class="btn btn-blue btn-sm" id="cal-retry" type="button">Retry Camera</button>
              <button class="btn btn-dark btn-sm" id="cal-use-grid" type="button">Use Reference Grid</button>
            </div>
          </div>
          <svg id="cal-svg" class="media-overlay-svg editable" viewBox="0 0 ${VW} ${VH}" preserveAspectRatio="none">
            ${buildOverlaySVG(calDraft, true)}
          </svg>
        </div>

        <div class="controls-rail">
          <div class="card">
            <h2 class="card-title">${window.GCIcons.get("lines")} How to Align</h2>
            <p class="muted" style="margin:0 0 10px;">
              Drag the <strong style="color:var(--yellow);">yellow crease</strong> to match your popping crease, and drag the <strong style="color:#8FD0FF;">blue wide lines</strong>. White center dots move the whole line; colored dots tilt endpoints.
            </p>
            <div class="setting-row" style="padding:8px 0;">
              <span style="font-weight:800;">Show Stumps Guide</span>
              <label class="switch">
                <input type="checkbox" id="cal-stumps-toggle" ${calDraft.showStumpsGuide ? "checked" : ""}>
                <span class="slider"></span>
              </label>
            </div>
          </div>

          <div class="grid-2">
            <button class="btn btn-dark" id="cal-reset" type="button">
              ${window.GCIcons.get("reset")}
              <span>Reset Lines</span>
            </button>
            <button class="btn btn-blue" id="cal-go-review" type="button">
              ${window.GCIcons.get("camera")}
              <span>To Review</span>
            </button>
          </div>
          <button class="btn btn-dark btn-sm" id="cal-toggle-grid" type="button">Switch Camera / Grid</button>
        </div>
      </div>
    `;

    const svg = el.querySelector("#cal-svg");
    const video = el.querySelector("#cal-video");
    const empty = el.querySelector("#cal-empty");
    const grid = el.querySelector("#cal-grid");

    bindOverlayDrag(svg, calDraft);

    const openCam = async () => {
      calStream = stopStream(calStream);
      calUsingGrid = false;
      grid.classList.add("hidden");
      svg.classList.add("hidden");
      empty.classList.remove("hidden");
      el.querySelector("#cal-err-title").textContent = "Opening Camera...";
      el.querySelector("#cal-err-body").textContent = "Allow camera access to line up crease and wide marks.";

      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        const info = cameraErrorMessage(null);
        el.querySelector("#cal-err-title").textContent = info.title;
        el.querySelector("#cal-err-body").textContent = info.body;
        video.classList.add("hidden");
        return;
      }

      try {
        calStream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: { ideal: "environment" }, width: { ideal: 1280 }, height: { ideal: 720 } },
          audio: false
        });
        video.srcObject = calStream;
        video.classList.remove("hidden");
        empty.classList.add("hidden");
        svg.classList.remove("hidden");
      } catch (err) {
        const info = cameraErrorMessage(err);
        el.querySelector("#cal-err-title").textContent = info.title;
        el.querySelector("#cal-err-body").textContent = info.body;
        video.classList.add("hidden");
      }
    };

    const showGrid = () => {
      calStream = stopStream(calStream);
      calUsingGrid = true;
      video.classList.add("hidden");
      empty.classList.add("hidden");
      grid.classList.remove("hidden");
      svg.classList.remove("hidden");
    };

    el.querySelector("#cal-retry").addEventListener("click", openCam);
    el.querySelector("#cal-use-grid").addEventListener("click", showGrid);
    el.querySelector("#cal-toggle-grid").addEventListener("click", () => {
      if (calUsingGrid) openCam();
      else showGrid();
    });

    el.querySelector("#cal-stumps-toggle").addEventListener("change", (e) => {
      calDraft.showStumpsGuide = e.target.checked;
      svg.innerHTML = buildOverlaySVG(calDraft, true);
    });

    el.querySelector("#cal-reset").addEventListener("click", () => {
      calDraft = JSON.parse(JSON.stringify(window.GCStorage.DEFAULT_CALIBRATION));
      el.querySelector("#cal-stumps-toggle").checked = calDraft.showStumpsGuide;
      svg.innerHTML = buildOverlaySVG(calDraft, true);
      showToast("Lines reset to default");
    });

    const saveNow = () => {
      window.GCStorage.saveCalibration(calDraft);
      showToast("Pitch lines saved on device!");
    };
    el.querySelector("#cal-save").addEventListener("click", saveNow);
    el.querySelector("#cal-go-review").addEventListener("click", () => {
      saveNow();
      go("review");
    });

    openCam();
  }

  /* ===================== 4. UMPIRE REVIEW SCREEN ===================== */
  function pickMimeType() {
    if (typeof MediaRecorder === "undefined") return "";
    const candidates = [
      "video/webm;codecs=vp9",
      "video/webm;codecs=vp8",
      "video/webm",
      "video/mp4"
    ];
    for (const c of candidates) {
      if (MediaRecorder.isTypeSupported && MediaRecorder.isTypeSupported(c)) return c;
    }
    return "";
  }

  function renderReview() {
    const el = document.getElementById("view-review");
    if (!el) return;
    const settings = window.GCStorage.getSettings();
    const cal = window.GCStorage.getCalibration();
    revShowOverlay = cal.showOverlay !== false;
    const shared = getSharedVideo();
    let fileFps = shared.meta.fileFps || settings.fileFps || 30;
    let realFps = shared.meta.realFps || settings.realFps || 120;
    revMode = shared.url ? "playback" : "idle";

    el.innerHTML = `
      <div class="topbar">
        <button class="icon-btn" type="button" data-nav="home" aria-label="Home">
          ${window.GCIcons.get("back")}
        </button>
        <h1 class="topbar-title">Umpire Review</h1>
        <button class="icon-btn" type="button" data-nav="calibrate" title="Calibrate lines" aria-label="Calibrate">
          ${window.GCIcons.get("lines")}
        </button>
      </div>

      <div class="orient-banner">
        <span style="width:24px;height:24px;flex-shrink:0;">${window.GCIcons.get("rotate")}</span>
        <span>Rotate sideways for larger slow-motion replay.</span>
      </div>

      <div class="stage-layout">
        <div>
          <div class="media-frame" id="rev-frame">
            <div class="media-zoom-wrap" id="rev-zoom-wrap">
              <video id="rev-video" playsinline webkit-playsinline muted preload="auto" class="${shared.url ? "" : "hidden"}"></video>
              <svg id="rev-svg" class="media-overlay-svg ${revShowOverlay ? "" : "hidden"}" viewBox="0 0 ${VW} ${VH}" preserveAspectRatio="none">
                ${buildOverlaySVG(cal, false)}
              </svg>
            </div>

            <div id="rev-rec-badge" class="rec-badge hidden">
              <span class="rec-dot"></span>
              <span id="rev-rec-time" class="tabular">0.0s</span>
            </div>

            <div class="zoom-hud" id="rev-zoom-hud">
              <button class="hud-pill" type="button" id="rev-z-out" aria-label="Zoom out">-</button>
              <span class="hud-pill tabular" id="rev-z-val">1.0x</span>
              <button class="hud-pill" type="button" id="rev-z-in" aria-label="Zoom in">+</button>
              <button class="hud-pill" type="button" id="rev-z-reset">Reset</button>
            </div>

            <div id="rev-empty" class="media-empty ${shared.url ? "hidden" : ""}">
              ${window.GCIcons.get("camera")}
              <div style="font-weight:900;font-size:1.05rem;" id="rev-empty-title">Record or Import a Ball</div>
              <div class="muted" id="rev-empty-body" style="max-width:340px;">Stays 100% on your phone. Zero uploads.</div>
              <div class="row-wrap" style="justify-content:center;">
                <button class="btn btn-red btn-sm" type="button" id="rev-start-cam">
                  ${window.GCIcons.get("record")}
                  <span>Record Ball</span>
                </button>
                <label class="btn btn-blue btn-sm" style="cursor:pointer;">
                  ${window.GCIcons.get("upload")}
                  <span>Import Video</span>
                  <input type="file" accept="video/*" id="rev-file-input" class="sr-only">
                </label>
              </div>
            </div>
          </div>

          <!-- Scrubber + Frame Readout -->
          <div id="rev-timeline" class="${shared.url ? "" : "hidden"}" style="margin-top:8px;">
            <input type="range" min="0" max="1000" value="0" class="frame-scrubber" id="rev-scrub" aria-label="Video timeline">
            <div class="frame-readout tabular">
              <span>Frame: <strong id="rev-frame-num">0</strong> / <span id="rev-frame-tot">0</span></span>
              <span>Video: <strong id="rev-cur-time">0.000s</strong></span>
              <span>Real: <strong id="rev-real-time">0.000s</strong></span>
            </div>
          </div>
        </div>

        <div class="controls-rail">
          <!-- Input / Record Bar -->
          <div class="grid-2" id="rev-source-bar">
            <button class="btn btn-red btn-sm" type="button" id="rev-btn-record">
              ${window.GCIcons.get("record")}
              <span id="rev-btn-record-lbl">Record</span>
            </button>
            <label class="btn btn-blue btn-sm" style="cursor:pointer;">
              ${window.GCIcons.get("upload")}
              <span>Import Slow-Mo</span>
              <input type="file" accept="video/*" id="rev-file-input-2" class="sr-only">
            </label>
          </div>

          <!-- Playback + Frame Step -->
          <div class="card" style="padding:10px 12px;">
            <div class="step-row">
              <button class="btn btn-dark" type="button" id="rev-step-m5">-5f</button>
              <button class="btn btn-dark" type="button" id="rev-step-m1" aria-label="Previous frame">${window.GCIcons.get("stepBack")}</button>
              <button class="btn btn-yellow" type="button" id="rev-play" aria-label="Play or pause">${window.GCIcons.get("play")}</button>
              <button class="btn btn-dark" type="button" id="rev-step-p1" aria-label="Next frame">${window.GCIcons.get("stepFwd")}</button>
              <button class="btn btn-dark" type="button" id="rev-step-p5">+5f</button>
            </div>

            <div class="row-wrap" style="margin-top:10px;justify-content:space-between;">
              <span class="muted" style="font-size:0.8rem;">Speed:</span>
              <div class="row-wrap" style="gap:6px;">
                ${[0.1, 0.25, 0.5, 0.75, 1].map((r) => `<button class="chip ${revPlaybackRate === r ? "active" : ""}" style="min-height:34px;padding:4px 9px;font-size:0.78rem;" type="button" data-rate="${r}">${r}x</button>`).join("")}
              </div>
            </div>
            <input type="range" min="0.1" max="1" step="0.05" value="${revPlaybackRate}" id="rev-rate-slider" style="width:100%;margin-top:6px;accent-color:var(--yellow);" aria-label="Playback speed slider">

            <div class="row" style="margin-top:8px;">
              <button class="btn ${revShowOverlay ? "btn-green" : "btn-dark"} btn-sm" style="flex:1;" type="button" id="rev-toggle-lines">
                ${window.GCIcons.get("lines")}
                <span>Lines: ${revShowOverlay ? "ON" : "OFF"}</span>
              </button>
              <button class="btn btn-orange btn-sm" style="flex:1;" type="button" id="rev-to-speed">
                ${window.GCIcons.get("speedMeter")}
                <span>Speed Meter</span>
              </button>
            </div>
          </div>

          <!-- FPS Fields -->
          <div class="card" style="padding:10px 12px;">
            <div class="grid-2">
              <div class="field" style="margin-bottom:0;">
                <label for="rev-file-fps">File FPS</label>
                <input class="input tabular" id="rev-file-fps" type="number" min="1" max="1000" value="${fileFps}" style="min-height:44px;">
              </div>
              <div class="field" style="margin-bottom:0;">
                <label for="rev-real-fps">Real Capture FPS</label>
                <input class="input tabular" id="rev-real-fps" type="number" min="1" max="2000" value="${realFps}" style="min-height:44px;">
              </div>
            </div>
            <div class="muted" style="font-size:0.76rem;margin-top:6px;">
              Slow-mo clips often save at 30 file FPS while recorded at 120 or 240 real FPS.
            </div>
          </div>

          <!-- Manual Umpire Decision Buttons -->
          <div class="card" style="padding:10px 12px;">
            <div class="muted" style="font-size:0.78rem;margin-bottom:8px;text-transform:uppercase;font-weight:900;">Your Manual Call (No Auto LBW)</div>
            <div class="decision-grid">
              <button class="btn btn-orange" type="button" data-dec="NO_BALL">
                ${window.GCIcons.get("ball")}
                <span>No Ball</span>
              </button>
              <button class="btn btn-blue" type="button" data-dec="WIDE">
                ${window.GCIcons.get("umpireHand")}
                <span>Wide</span>
              </button>
              <button class="btn btn-red" type="button" data-dec="OUT">
                ${window.GCIcons.get("stumps")}
                <span>Out</span>
              </button>
              <button class="btn btn-green" type="button" data-dec="NOT_OUT">
                ${window.GCIcons.get("check")}
                <span>Not Out</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    `;

    const frame = el.querySelector("#rev-frame");
    const zoomWrap = el.querySelector("#rev-zoom-wrap");
    const video = el.querySelector("#rev-video");
    const svg = el.querySelector("#rev-svg");
    const empty = el.querySelector("#rev-empty");
    const timeline = el.querySelector("#rev-timeline");
    const scrub = el.querySelector("#rev-scrub");
    const playBtn = el.querySelector("#rev-play");
    const recBtn = el.querySelector("#rev-btn-record");
    const recBtnLbl = el.querySelector("#rev-btn-record-lbl");
    const recBadge = el.querySelector("#rev-rec-badge");
    const recTimeEl = el.querySelector("#rev-rec-time");

    revZoomState = attachZoomPan(frame, zoomWrap, (s) => {
      el.querySelector("#rev-z-val").textContent = s.toFixed(1) + "x";
    });
    el.querySelector("#rev-z-in").addEventListener("click", () => revZoomState.zoomIn());
    el.querySelector("#rev-z-out").addEventListener("click", () => revZoomState.zoomOut());
    el.querySelector("#rev-z-reset").addEventListener("click", () => revZoomState.reset());

    const getFileFps = () => Math.max(1, Number(el.querySelector("#rev-file-fps").value) || 30);
    const getRealFps = () => Math.max(1, Number(el.querySelector("#rev-real-fps").value) || 120);

    const persistFps = () => {
      const f = getFileFps();
      const r = getRealFps();
      window.GCStorage.updateSettings({ fileFps: f, realFps: r });
      setSharedVideo(getSharedVideo().url, { fileFps: f, realFps: r });
      updateReadout();
    };
    el.querySelector("#rev-file-fps").addEventListener("change", persistFps);
    el.querySelector("#rev-real-fps").addEventListener("change", persistFps);

    const updateReadout = () => {
      const dur = video.duration || 0;
      const t = video.currentTime || 0;
      const ff = getFileFps();
      const rf = getRealFps();
      const curF = Math.round(t * ff);
      const totF = Math.round(dur * ff);
      el.querySelector("#rev-frame-num").textContent = curF;
      el.querySelector("#rev-frame-tot").textContent = totF;
      el.querySelector("#rev-cur-time").textContent = t.toFixed(3) + "s";
      el.querySelector("#rev-real-time").textContent = (t * (ff / rf)).toFixed(3) + "s";
      if (dur > 0) scrub.value = Math.round((t / dur) * 1000);
    };

    const loadVideoUrl = (url, meta) => {
      revStream = stopStream(revStream);
      clearInterval(revRecTimer);
      recBadge.classList.add("hidden");
      recBtnLbl.textContent = "Record";
      video.srcObject = null;
      video.src = url;
      video.muted = true;
      video.playbackRate = revPlaybackRate;
      video.classList.remove("hidden");
      empty.classList.add("hidden");
      timeline.classList.remove("hidden");
      revMode = "playback";
      if (revZoomState) revZoomState.reset();
      setSharedVideo(url, Object.assign({ fileFps: getFileFps(), realFps: getRealFps() }, meta || {}));
    };

    if (shared.url) {
      video.src = shared.url;
      video.playbackRate = revPlaybackRate;
    }

    video.addEventListener("loadedmetadata", () => {
      video.playbackRate = revPlaybackRate;
      updateReadout();
    });
    video.addEventListener("timeupdate", updateReadout);
    video.addEventListener("seeked", updateReadout);
    video.addEventListener("play", () => { playBtn.innerHTML = window.GCIcons.get("pause"); });
    video.addEventListener("pause", () => { playBtn.innerHTML = window.GCIcons.get("play"); });
    video.addEventListener("ended", () => { playBtn.innerHTML = window.GCIcons.get("play"); });

    scrub.addEventListener("input", () => {
      if (!video.duration || revMode !== "playback") return;
      video.pause();
      video.currentTime = (Number(scrub.value) / 1000) * video.duration;
      updateReadout();
    });

    const stepFrames = (delta) => {
      if (revMode !== "playback" || !video.src) {
        showToast("Record or import a video first");
        return;
      }
      video.pause();
      const ff = getFileFps();
      const next = clamp((video.currentTime || 0) + delta / ff, 0, video.duration || 0);
      video.currentTime = next;
      updateReadout();
    };

    el.querySelector("#rev-step-m5").addEventListener("click", () => stepFrames(-5));
    el.querySelector("#rev-step-m1").addEventListener("click", () => stepFrames(-1));
    el.querySelector("#rev-step-p1").addEventListener("click", () => stepFrames(1));
    el.querySelector("#rev-step-p5").addEventListener("click", () => stepFrames(5));

    playBtn.addEventListener("click", () => {
      if (revMode !== "playback" || !video.src) {
        showToast("Record or import a video first");
        return;
      }
      if (video.paused) {
        video.playbackRate = revPlaybackRate;
        video.play().catch(() => {});
      } else {
        video.pause();
      }
    });

    const setRate = (r) => {
      revPlaybackRate = clamp(Number(r) || 0.25, 0.1, 1);
      video.playbackRate = revPlaybackRate;
      el.querySelector("#rev-rate-slider").value = revPlaybackRate;
      el.querySelectorAll("[data-rate]").forEach((c) => {
        c.classList.toggle("active", Math.abs(Number(c.getAttribute("data-rate")) - revPlaybackRate) < 0.01);
      });
    };
    el.querySelectorAll("[data-rate]").forEach((c) => {
      c.addEventListener("click", () => setRate(c.getAttribute("data-rate")));
    });
    el.querySelector("#rev-rate-slider").addEventListener("input", (e) => setRate(e.target.value));

    const handleFile = (file) => {
      if (!file) return;
      const url = URL.createObjectURL(file);
      loadVideoUrl(url, { name: file.name });
      showToast("Video loaded on device");
    };
    el.querySelector("#rev-file-input").addEventListener("change", (e) => handleFile(e.target.files[0]));
    el.querySelector("#rev-file-input-2").addEventListener("change", (e) => handleFile(e.target.files[0]));

    const startCameraAndRecord = async () => {
      if (revRecorder && revRecorder.state === "recording") {
        revRecorder.stop();
        window.GCAudio.recordStop();
        return;
      }
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        const info = cameraErrorMessage(null);
        empty.classList.remove("hidden");
        el.querySelector("#rev-empty-title").textContent = info.title;
        el.querySelector("#rev-empty-body").textContent = info.body;
        return;
      }
      try {
        revStream = stopStream(revStream);
        revStream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: { ideal: "environment" }, width: { ideal: 1280 }, height: { ideal: 720 }, frameRate: { ideal: 60 } },
          audio: false
        });
        video.src = "";
        video.srcObject = revStream;
        video.muted = true;
        video.classList.remove("hidden");
        empty.classList.add("hidden");
        timeline.classList.add("hidden");
        await video.play().catch(() => {});

        if (typeof MediaRecorder === "undefined") {
          showToast("Recording not supported on this browser; please import video.");
          return;
        }
        const mime = pickMimeType();
        revChunks = [];
        revRecorder = mime ? new MediaRecorder(revStream, { mimeType: mime }) : new MediaRecorder(revStream);
        revRecorder.ondataavailable = (ev) => { if (ev.data && ev.data.size > 0) revChunks.push(ev.data); };
        revRecorder.onstop = () => {
          clearInterval(revRecTimer);
          recBadge.classList.add("hidden");
          recBtnLbl.textContent = "Record";
          const blob = new Blob(revChunks, { type: mime || "video/webm" });
          const url = URL.createObjectURL(blob);
          // Match real FPS to camera setting if user hasn't picked slow-mo
          loadVideoUrl(url, { name: "recorded-ball.webm" });
          showToast("Clip ready for slow-mo review!");
        };
        revRecorder.start();
        revMode = "camera";
        revRecStart = Date.now();
        recBadge.classList.remove("hidden");
        recBtnLbl.textContent = "Stop";
        window.GCAudio.recordStart();
        revRecTimer = setInterval(() => {
          recTimeEl.textContent = ((Date.now() - revRecStart) / 1000).toFixed(1) + "s";
        }, 100);
      } catch (err) {
        const info = cameraErrorMessage(err);
        empty.classList.remove("hidden");
        video.classList.add("hidden");
        el.querySelector("#rev-empty-title").textContent = info.title;
        el.querySelector("#rev-empty-body").textContent = info.body;
        showToast(info.title);
      }
    };

    recBtn.addEventListener("click", startCameraAndRecord);
    el.querySelector("#rev-start-cam").addEventListener("click", startCameraAndRecord);

    el.querySelector("#rev-toggle-lines").addEventListener("click", (e) => {
      revShowOverlay = !revShowOverlay;
      svg.classList.toggle("hidden", !revShowOverlay);
      const btn = e.currentTarget;
      btn.className = "btn btn-sm " + (revShowOverlay ? "btn-green" : "btn-dark");
      btn.innerHTML = `${window.GCIcons.get("lines")}<span>Lines: ${revShowOverlay ? "ON" : "OFF"}</span>`;
      const saved = window.GCStorage.getCalibration();
      saved.showOverlay = revShowOverlay;
      window.GCStorage.saveCalibration(saved);
    });

    el.querySelector("#rev-to-speed").addEventListener("click", () => {
      persistFps();
      go("speed");
    });

    el.querySelectorAll("[data-dec]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const type = btn.getAttribute("data-dec");
        showDecision(type);
      });
    });
  }

  function cleanup() {
    calStream = stopStream(calStream);
    if (revRecorder && revRecorder.state === "recording") {
      try { revRecorder.stop(); } catch (e) {}
    }
    clearInterval(revRecTimer);
    revStream = stopStream(revStream);
  }

  window.GCApp.registerView("calibrate", { onShow: renderCalibrate, onLeave: cleanup });
  window.GCApp.registerView("review", { onShow: renderReview, onLeave: cleanup });

  return {
    attachZoomPan,
    buildOverlaySVG,
    cameraErrorMessage,
    pickMimeType,
    stopStream
  };
})();
