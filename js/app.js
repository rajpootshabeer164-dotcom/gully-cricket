/* Gully Cricket PWA — App Router, Splash, Orientation, Decision Overlay, Modals */
window.GCApp = (function () {
  const views = {};
  let currentView = "home";
  let toastTimer = null;
  let sharedVideoBlobUrl = null;
  let sharedVideoMeta = { fileFps: 30, realFps: 120, name: "" };

  const reducedMotion = () =>
    window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  function showToast(msg, duration) {
    const el = document.getElementById("toast");
    if (!el) return;
    el.textContent = msg;
    el.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.remove("show"), duration || 2200);
  }

  function formatDate(iso) {
    try {
      const d = new Date(iso);
      return d.toLocaleDateString(undefined, { day: "numeric", month: "short", year: "numeric" });
    } catch (e) {
      return "";
    }
  }

  function esc(str) {
    return String(str == null ? "" : str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function setSharedVideo(url, meta) {
    if (sharedVideoBlobUrl && sharedVideoBlobUrl !== url && sharedVideoBlobUrl.startsWith("blob:")) {
      // Keep object URL alive until replaced by a newer clip so switching Review <-> Speed is instant
      try { URL.revokeObjectURL(sharedVideoBlobUrl); } catch (e) {}
    }
    sharedVideoBlobUrl = url;
    if (meta) sharedVideoMeta = Object.assign({}, sharedVideoMeta, meta);
  }

  function getSharedVideo() {
    return { url: sharedVideoBlobUrl, meta: Object.assign({}, sharedVideoMeta) };
  }

  function tryOrientation(mode) {
    try {
      if (!screen.orientation) return;
      if (mode === "landscape" && screen.orientation.lock) {
        screen.orientation.lock("landscape").catch(() => {});
      } else if (mode === "portrait" && screen.orientation.lock) {
        screen.orientation.lock("portrait").catch(() => {
          try { if (screen.orientation.unlock) screen.orientation.unlock(); } catch (_) {}
        });
      } else if (screen.orientation.unlock) {
        screen.orientation.unlock();
      }
    } catch (e) {}
  }

  function registerView(name, handlers) {
    views[name] = handlers;
  }

  function updateHomeBanner() {
    const active = window.GCStorage.getActiveMatch();
    const banner = document.getElementById("home-resume");
    if (!banner) return;
    if (!active || active.completed) {
      banner.classList.add("hidden");
      return;
    }
    const inn = active.innings[active.currentInnings];
    const overs = Math.floor(inn.balls / 6) + "." + (inn.balls % 6);
    document.getElementById("resume-teams").textContent = active.teamA + " vs " + active.teamB;
    document.getElementById("resume-score").textContent =
      inn.battingTeam + ": " + inn.runs + "/" + inn.wickets + " (" + overs + " / " + active.overs + " ov)";
    banner.classList.remove("hidden");
  }

  function go(name) {
    if (currentView === name && views[name] && views[name].onShow) {
      views[name].onShow();
      return;
    }
    // Notify leaving view (stops cameras/videos cleanly)
    if (views[currentView] && views[currentView].onLeave) {
      try { views[currentView].onLeave(); } catch (e) {}
    }

    document.querySelectorAll(".view").forEach((v) => v.classList.remove("active"));
    const target = document.getElementById("view-" + name);
    if (!target) return;
    target.classList.add("active");
    currentView = name;

    // Portrait for menus, landscape for camera/review
    if (name === "calibrate" || name === "review" || name === "speed") {
      tryOrientation("landscape");
    } else {
      tryOrientation("portrait");
    }

    if (name === "home") updateHomeBanner();

    if (views[name] && views[name].onShow) {
      try { views[name].onShow(); } catch (e) { console.error(e); }
    }
    window.scrollTo({ top: 0, behavior: "auto" });
  }

  function bounceButton(btn) {
    if (!btn || reducedMotion()) return;
    btn.classList.remove("is-bouncing");
    void btn.offsetWidth;
    btn.classList.add("is-bouncing");
  }

  function showDecision(type, subtitle) {
    const overlay = document.getElementById("decision-overlay");
    if (!overlay) return;
    const labels = {
      OUT: "OUT!",
      NOT_OUT: "NOT OUT",
      WIDE: "WIDE BALL",
      NO_BALL: "NO BALL"
    };
    const notes = {
      OUT: "Umpire call: Wicket!",
      NOT_OUT: "Umpire call: Safe!",
      WIDE: "Extra run & re-bowl",
      NO_BALL: "Extra run & Free Hit!"
    };
    overlay.className = "dec-" + type;
    overlay.innerHTML = `
      ${window.GCIcons.umpireFigure(type)}
      <div class="decision-badge">${esc(labels[type] || type)}</div>
      <div style="font-size:1.15rem;font-weight:900;opacity:0.95;">${esc(subtitle || notes[type] || "")}</div>
      <button class="btn btn-dark btn-lg" id="btn-dec-close" type="button" style="min-width:220px;margin-top:8px;">
        ${window.GCIcons.get("check")}
        <span>Done</span>
      </button>
    `;
    window.GCAudio.decision(type);
    const close = () => {
      overlay.classList.add("hidden");
      overlay.className = "hidden";
    };
    overlay.querySelector("#btn-dec-close").addEventListener("click", close);
    overlay.onclick = (e) => {
      if (e.target === overlay) close();
    };
  }

  function showModal(html, onBind) {
    const root = document.getElementById("modal-root");
    if (!root) return;
    root.innerHTML = `<div class="modal-card">${html}</div>`;
    root.classList.remove("hidden");
    window.GCIcons.hydrateIcons(root);
    root.onclick = (e) => {
      if (e.target === root) closeModal();
    };
    if (onBind) onBind(root, closeModal);
  }

  function closeModal() {
    const root = document.getElementById("modal-root");
    if (!root) return;
    root.classList.add("hidden");
    root.innerHTML = "";
  }

  function confirmModal(title, message, confirmLabel, confirmColor, onConfirm) {
    showModal(
      `
        <h2 class="modal-title">${esc(title)}</h2>
        <p style="margin:0;font-weight:700;color:var(--text-muted);">${esc(message)}</p>
        <div class="grid-2">
          <button class="btn btn-dark" type="button" id="m-cancel">Cancel</button>
          <button class="btn ${confirmColor || "btn-red"}" type="button" id="m-confirm">${esc(confirmLabel || "Confirm")}</button>
        </div>
      `,
      (root, close) => {
        root.querySelector("#m-cancel").addEventListener("click", close);
        root.querySelector("#m-confirm").addEventListener("click", () => {
          close();
          if (onConfirm) onConfirm();
        });
      }
    );
  }

  function initSplash() {
    const splash = document.getElementById("splash");
    const art = document.getElementById("splash-art");
    if (!splash || !art) return;
    art.innerHTML = window.GCIcons.splashSVG();
    const finish = () => {
      if (splash.classList.contains("done")) return;
      splash.classList.add("done");
      setTimeout(() => { splash.style.display = "none"; }, 380);
    };
    splash.addEventListener("click", finish);
    splash.addEventListener("keydown", (e) => {
      if (e.key === "Enter" || e.key === " ") finish();
    });
    const delay = reducedMotion() ? 700 : 2300;
    setTimeout(finish, delay);
  }

  function updateOfflineBadge(statusText) {
    const pill = document.getElementById("offline-pill");
    if (!pill) return;
    if (statusText) {
      pill.textContent = statusText;
      return;
    }
    pill.textContent = navigator.onLine ? "Ready Offline" : "Offline Mode";
  }

  function registerSW() {
    if (!("serviceWorker" in navigator)) return;
    navigator.serviceWorker.ready.then(() => {
      updateOfflineBadge("Ready Offline");
    }).catch(() => {});
  }

  function init() {
    window.GCIcons.hydrateIcons(document);
    initSplash();
    updateHomeBanner();
    updateOfflineBadge();

    // Global click sound + bounce + navigation delegation
    document.addEventListener("click", (e) => {
      window.GCAudio.unlock();
      const btn = e.target.closest("button");
      if (btn && !btn.disabled) {
        bounceButton(btn);
        if (!btn.hasAttribute("data-silent")) window.GCAudio.tap();
      }
      const nav = e.target.closest("[data-nav]");
      if (nav) {
        go(nav.getAttribute("data-nav"));
      }
    });

    const resumeBtn = document.getElementById("btn-resume-match");
    if (resumeBtn) {
      resumeBtn.addEventListener("click", () => go("scorer"));
    }

    window.addEventListener("online", () => updateOfflineBadge());
    window.addEventListener("offline", () => updateOfflineBadge());

    registerSW();
  }

  document.addEventListener("DOMContentLoaded", init);

  return {
    registerView,
    go,
    getCurrentView: () => currentView,
    showToast,
    showDecision,
    showModal,
    closeModal,
    confirmModal,
    esc,
    formatDate,
    reducedMotion,
    setSharedVideo,
    getSharedVideo,
    updateHomeBanner,
    updateOfflineBadge
  };
})();
