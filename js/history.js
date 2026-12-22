/* Gully Cricket PWA — History (Matches + Fastest Bowlers) & Settings */
window.GCHistory = (function () {
  const { esc, formatDate, showToast, confirmModal, updateHomeBanner } = window.GCApp;

  let activeTab = "matches";

  function fmtOvers(balls) {
    return Math.floor(balls / 6) + "." + (balls % 6);
  }

  function renderHistory() {
    const el = document.getElementById("view-history");
    if (!el) return;
    const matches = window.GCStorage.getMatches();
    const bowlers = window.GCStorage.getBowlerSpeeds();
    const unit = window.GCStorage.getSettings().unit;

    el.innerHTML = `
      <div class="topbar">
        <button class="icon-btn" type="button" data-nav="home" aria-label="Home">
          ${window.GCIcons.get("back")}
        </button>
        <h1 class="topbar-title">History</h1>
        <span style="width:30px;height:30px;color:var(--yellow);">${window.GCIcons.get("trophy")}</span>
      </div>

      <div class="tabs" role="tablist">
        <button class="tab-btn ${activeTab === "matches" ? "active" : ""}" id="tab-matches" type="button" role="tab">
          Matches (${matches.length})
        </button>
        <button class="tab-btn ${activeTab === "bowlers" ? "active" : ""}" id="tab-bowlers" type="button" role="tab">
          Fastest (${bowlers.length})
        </button>
      </div>

      <div id="hist-content" style="display:flex;flex-direction:column;gap:12px;"></div>
    `;

    const content = el.querySelector("#hist-content");
    if (activeTab === "matches") {
      if (!matches.length) {
        content.innerHTML = `
          <div class="card" style="text-align:center;padding:28px 16px;">
            <div style="width:54px;height:54px;color:var(--yellow);margin:0 auto 10px;">${window.GCIcons.get("bat")}</div>
            <div style="font-weight:900;font-size:1.1rem;">No Finished Matches Yet</div>
            <p class="muted" style="margin:6px 0 14px;">Completed matches save automatically on this device.</p>
            <button class="btn btn-yellow btn-sm" type="button" data-nav="setup">Start a Match</button>
          </div>
        `;
      } else {
        content.innerHTML = matches.map((m) => `
          <div class="history-item">
            <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:10px;">
              <div style="min-width:0;">
                <div style="font-weight:900;font-size:1.08rem;">${esc(m.teamA)} vs ${esc(m.teamB)}</div>
                <div class="muted" style="font-size:0.8rem;">${esc(formatDate(m.date))} &bull; ${m.overs} overs</div>
              </div>
              <button class="icon-btn" style="min-width:40px;min-height:40px;padding:0;" type="button" data-del-match="${esc(m.id)}" aria-label="Delete match">
                ${window.GCIcons.get("trash")}
              </button>
            </div>
            <div style="display:flex;flex-direction:column;gap:4px;">
              ${(m.innings || []).map((inn) => `
                <div style="display:flex;justify-content:space-between;font-weight:800;font-size:0.95rem;">
                  <span>${esc(inn.battingTeam)}</span>
                  <span class="tabular" style="color:var(--yellow);">${inn.runs}/${inn.wickets} (${fmtOvers(inn.balls)} ov)</span>
                </div>
              `).join("")}
            </div>
            <div style="display:inline-flex;align-items:center;gap:6px;padding:6px 12px;border-radius:10px;background:var(--bg-deep);color:var(--green);font-weight:900;font-size:0.86rem;">
              <span style="width:18px;height:18px;display:inline-flex;">${window.GCIcons.get("trophy")}</span>
              <span>${esc(m.resultText || m.winner)}</span>
            </div>
          </div>
        `).join("");

        content.querySelectorAll("[data-del-match]").forEach((btn) => {
          btn.addEventListener("click", () => {
            const id = btn.getAttribute("data-del-match");
            confirmModal("Delete Match?", "Remove this match from your history?", "Delete", "btn-red", () => {
              window.GCStorage.deleteMatch(id);
              renderHistory();
              showToast("Match deleted");
            });
          });
        });
      }
    } else {
      if (!bowlers.length) {
        content.innerHTML = `
          <div class="card" style="text-align:center;padding:28px 16px;">
            <div style="width:54px;height:54px;color:var(--orange);margin:0 auto 10px;">${window.GCIcons.get("speedMeter")}</div>
            <div style="font-weight:900;font-size:1.1rem;">No Speeds Recorded Yet</div>
            <p class="muted" style="margin:6px 0 14px;">Measure a delivery in Speed Meter and save your fastest bowlers.</p>
            <button class="btn btn-orange btn-sm" type="button" data-nav="speed">Open Speed Meter</button>
          </div>
        `;
      } else {
        content.innerHTML = bowlers.map((b, idx) => {
          const rankClass = idx === 0 ? "rank-1" : idx === 1 ? "rank-2" : idx === 2 ? "rank-3" : "";
          const mainSpeed = unit === "mph" ? b.bestMph.toFixed(1) + " mph" : b.bestKmh.toFixed(1) + " km/h";
          const altSpeed = unit === "mph" ? b.bestKmh.toFixed(1) + " km/h" : b.bestMph.toFixed(1) + " mph";
          return `
            <div class="history-item">
              <div style="display:flex;align-items:center;gap:12px;">
                <div class="rank-badge ${rankClass} tabular">${idx + 1}</div>
                <div style="flex:1;min-width:0;">
                  <div style="font-weight:900;font-size:1.08rem;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${esc(b.name)}</div>
                  <div class="muted tabular" style="font-size:0.78rem;">${b.distance}m &bull; ${b.realFps} fps &bull; ${b.count || 1} balls &bull; ${esc(formatDate(b.date))}</div>
                </div>
                <div style="text-align:right;">
                  <div class="tabular" style="font-weight:900;font-size:1.18rem;color:var(--yellow);">${mainSpeed}</div>
                  <div class="muted tabular" style="font-size:0.78rem;">${altSpeed}</div>
                </div>
                <button class="icon-btn" style="min-width:38px;min-height:38px;padding:0;" type="button" data-del-sp="${esc(b.id)}" aria-label="Delete bowler">
                  ${window.GCIcons.get("trash")}
                </button>
              </div>
            </div>
          `;
        }).join("");

        content.querySelectorAll("[data-del-sp]").forEach((btn) => {
          btn.addEventListener("click", () => {
            const id = btn.getAttribute("data-del-sp");
            confirmModal("Remove Bowler?", "Delete this bowler's speed record?", "Delete", "btn-red", () => {
              window.GCStorage.deleteBowlerSpeed(id);
              renderHistory();
              showToast("Speed record removed");
            });
          });
        });
      }
    }

    el.querySelector("#tab-matches").addEventListener("click", () => { activeTab = "matches"; renderHistory(); });
    el.querySelector("#tab-bowlers").addEventListener("click", () => { activeTab = "bowlers"; renderHistory(); });
  }

  function renderSettings() {
    const el = document.getElementById("view-settings");
    if (!el) return;
    const s = window.GCStorage.getSettings();
    const matchCount = window.GCStorage.getMatches().length;
    const bowlerCount = window.GCStorage.getBowlerSpeeds().length;

    el.innerHTML = `
      <div class="topbar">
        <button class="icon-btn" type="button" data-nav="home" aria-label="Home">
          ${window.GCIcons.get("back")}
        </button>
        <h1 class="topbar-title">Settings</h1>
        <span style="width:30px;height:30px;color:var(--red);">${window.GCIcons.get("settings")}</span>
      </div>

      <div class="card">
        <h2 class="card-title">${window.GCIcons.get("soundOn")} Audio &amp; Display</h2>

        <div class="setting-row">
          <div>
            <div style="font-weight:900;">Sound Effects</div>
            <div class="muted" style="font-size:0.84rem;">Bat hits, umpire calls, whistles</div>
          </div>
          <label class="switch">
            <input type="checkbox" id="set-sound" ${s.sound ? "checked" : ""}>
            <span class="slider"></span>
          </label>
        </div>

        <div class="setting-row">
          <div>
            <div style="font-weight:900;">Test Sound</div>
            <div class="muted" style="font-size:0.84rem;">Check phone speaker volume</div>
          </div>
          <button class="btn btn-green btn-sm" id="set-test-sound" type="button">Play</button>
        </div>

        <div class="setting-row">
          <div>
            <div style="font-weight:900;">Primary Speed Unit</div>
            <div class="muted" style="font-size:0.84rem;">Both units are always shown</div>
          </div>
          <div class="row" style="gap:6px;">
            <button class="chip ${s.unit === "kmh" ? "active" : ""}" type="button" id="set-unit-kmh">km/h</button>
            <button class="chip ${s.unit === "mph" ? "active" : ""}" type="button" id="set-unit-mph">mph</button>
          </div>
        </div>

        <div class="setting-row">
          <div>
            <div style="font-weight:900;">Default Pitch Distance</div>
            <div class="muted" style="font-size:0.84rem;">Meters (standard gully: 18.9 m)</div>
          </div>
          <input class="input tabular" id="set-dist" type="number" step="0.1" min="1" max="40" value="${Number(s.defaultDistance) || 18.9}" style="width:104px;min-height:44px;text-align:center;">
        </div>
      </div>

      <div class="card">
        <h2 class="card-title">${window.GCIcons.get("stumps")} Device &amp; Offline Data</h2>
        <div class="muted" style="margin-bottom:12px;">
          Stored locally on this device only. No accounts, no servers, no uploads.<br>
          Saved: <strong style="color:#fff;">${matchCount}</strong> matches &bull; <strong style="color:#fff;">${bowlerCount}</strong> bowlers
        </div>
        <div class="hint-box" style="margin-bottom:12px;" id="set-sw-status">Checking offline cache status...</div>
        <button class="btn btn-red btn-full" id="set-reset" type="button">
          ${window.GCIcons.get("trash")}
          <span>Reset All Data</span>
        </button>
      </div>

      <div class="card" style="text-align:center;">
        <div style="font-weight:900;color:var(--yellow);">Gully Cricket PWA v1.0</div>
        <div class="muted" style="font-size:0.82rem;margin-top:4px;">Plain HTML, CSS &amp; JavaScript &bull; 100% Offline</div>
      </div>
    `;

    el.querySelector("#set-sound").addEventListener("change", (e) => {
      window.GCStorage.updateSettings({ sound: e.target.checked });
      if (e.target.checked) window.GCAudio.run(4);
      showToast(e.target.checked ? "Sound ON" : "Sound OFF");
    });

    el.querySelector("#set-test-sound").addEventListener("click", () => {
      if (!window.GCStorage.getSettings().sound) {
        showToast("Turn Sound Effects ON first");
        return;
      }
      window.GCAudio.victory();
    });

    const setUnit = (u) => {
      window.GCStorage.updateSettings({ unit: u });
      el.querySelector("#set-unit-kmh").classList.toggle("active", u === "kmh");
      el.querySelector("#set-unit-mph").classList.toggle("active", u === "mph");
      showToast("Primary unit: " + (u === "mph" ? "mph" : "km/h"));
    };
    el.querySelector("#set-unit-kmh").addEventListener("click", () => setUnit("kmh"));
    el.querySelector("#set-unit-mph").addEventListener("click", () => setUnit("mph"));

    el.querySelector("#set-dist").addEventListener("change", (e) => {
      const v = Math.min(40, Math.max(1, Number(e.target.value) || 18.9));
      e.target.value = v;
      window.GCStorage.updateSettings({ defaultDistance: v });
      showToast("Default distance: " + v + " m");
    });

    el.querySelector("#set-reset").addEventListener("click", () => {
      confirmModal(
        "Reset All Data?",
        "This permanently deletes your live match, match history, fastest bowler speeds, saved calibration lines, and settings on this device.",
        "Yes, Reset Everything",
        "btn-red",
        () => {
          window.GCStorage.resetAll();
          updateHomeBanner();
          renderSettings();
          showToast("All device data cleared");
        }
      );
    });

    // Display real service worker cache readiness
    const swEl = el.querySelector("#set-sw-status");
    if ("serviceWorker" in navigator) {
      navigator.serviceWorker.getRegistration().then((reg) => {
        if (reg && reg.active) {
          swEl.textContent = "Offline status: Cached and ready to use without internet.";
        } else {
          swEl.textContent = "Offline status: Open over HTTPS (e.g. GitHub Pages) or localhost to cache offline.";
        }
      }).catch(() => {
        swEl.textContent = "Offline status: Unavailable in this browser context.";
      });
    } else {
      swEl.textContent = "Offline status: Service workers are not supported here.";
    }
  }

  window.GCApp.registerView("history", { onShow: renderHistory });
  window.GCApp.registerView("settings", { onShow: renderSettings });

  return { renderHistory, renderSettings };
})();
