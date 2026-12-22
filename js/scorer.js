/* Gully Cricket PWA — Match Setup & Semi-Automatic One-Tap Live Scorer */
window.GCScorer = (function () {
  const { esc, showToast, showModal, closeModal, confirmModal, go, updateHomeBanner } = window.GCApp;

  let setupDraft = {
    teamA: "Gully Kings",
    teamB: "Street XI",
    playersA: "",
    playersB: "",
    overs: 5,
    wickets: 5,
    batFirst: "A"
  };

  // Tracks the last completed match object so "Undo Last Ball" works even from Match Complete
  let lastCompletedMatch = null;
  // Tracks whether the user just tapped Wide or No Ball so optional extra-run strip shows inline
  let lastExtraAdjust = null; // { kind: 'WD'|'NB', extra: 0 }

  function parsePlayers(text, fallbackPrefix, count) {
    const list = String(text || "")
      .split(/[\n,]+/)
      .map((s) => s.trim())
      .filter(Boolean);
    if (list.length >= 2) return list;
    const out = list.slice();
    const needed = Math.max(count || 2, 2);
    while (out.length < needed) out.push(fallbackPrefix + " " + (out.length + 1));
    return out;
  }

  function fmtOvers(balls) {
    return Math.floor(balls / 6) + "." + (balls % 6);
  }

  function calcRate(runs, balls) {
    if (!balls) return "0.00";
    return (runs / (balls / 6)).toFixed(2);
  }

  function calcEcon(runs, balls) {
    if (!balls) return "0.0";
    return (runs / (balls / 6)).toFixed(1);
  }

  function calcSR(runs, balls) {
    if (!balls) return "0";
    return String(Math.round((runs / balls) * 100));
  }

  function makeInnings(battingTeam, bowlingTeam, batPlayers, bowlPlayers) {
    return {
      battingTeam,
      bowlingTeam,
      batPlayers,
      bowlPlayers,
      runs: 0,
      wickets: 0,
      balls: 0, // legal balls only
      extras: { wides: 0, noBalls: 0 },
      striker: batPlayers[0] || "Batter 1",
      nonStriker: batPlayers[1] || "Batter 2",
      nextBatterIdx: 2,
      bowler: bowlPlayers[0] || "Bowler 1",
      battingStats: {}, // name -> { runs, balls, fours, sixes, out }
      bowlingStats: {}, // name -> { runs, balls, wickets }
      overLog: [], // current over ball labels
      allBalls: [], // event history
      fallOfWickets: []
    };
  }

  function ensureBatStat(inn, name) {
    if (!inn.battingStats[name]) {
      inn.battingStats[name] = { runs: 0, balls: 0, fours: 0, sixes: 0, out: false };
    }
    return inn.battingStats[name];
  }

  function ensureBowlStat(inn, name) {
    if (!inn.bowlingStats[name]) {
      inn.bowlingStats[name] = { runs: 0, balls: 0, wickets: 0 };
    }
    return inn.bowlingStats[name];
  }

  function pushUndo(match) {
    const snap = {
      currentInnings: match.currentInnings,
      target: match.target,
      innings: match.innings,
      completed: match.completed,
      resultText: match.resultText,
      winner: match.winner
    };
    if (!match.undoStack) match.undoStack = [];
    match.undoStack.push(JSON.stringify(snap));
    if (match.undoStack.length > 240) match.undoStack.shift();
  }

  function saveMatch(match) {
    match.updatedAt = new Date().toISOString();
    window.GCStorage.setActiveMatch(match);
    updateHomeBanner();
  }

  function getMatch() {
    return window.GCStorage.getActiveMatch();
  }

  function swapStrike(inn) {
    const tmp = inn.striker;
    inn.striker = inn.nonStriker;
    inn.nonStriker = tmp;
  }

  function renderInningsScorecardHTML(inn) {
    const batters = Object.keys(inn.battingStats || {});
    const bowlers = Object.keys(inn.bowlingStats || {});
    return `
      <div class="card" style="padding:12px;">
        <div style="display:flex;justify-content:space-between;align-items:baseline;margin-bottom:8px;">
          <strong style="font-size:1.05rem;color:var(--yellow);">${esc(inn.battingTeam)}</strong>
          <strong class="tabular" style="font-size:1.25rem;">${inn.runs}/${inn.wickets} <span class="muted">(${fmtOvers(inn.balls)} ov)</span></strong>
        </div>
        <table class="scorecard-table">
          <thead>
            <tr>
              <th>Batter</th>
              <th class="num">R</th>
              <th class="num">B</th>
              <th class="num">4s</th>
              <th class="num">6s</th>
              <th class="num">SR</th>
            </tr>
          </thead>
          <tbody>
            ${batters.length ? batters.map((name) => {
              const st = inn.battingStats[name];
              const isIn = !st.out && (name === inn.striker || name === inn.nonStriker);
              const mark = name === inn.striker && !st.out ? " *" : isIn ? "" : st.out ? " (out)" : "";
              return `
                <tr>
                  <td>${esc(name)}<span class="muted" style="font-size:0.75rem;">${mark}</span></td>
                  <td class="num" style="color:var(--yellow);">${st.runs}</td>
                  <td class="num">${st.balls}</td>
                  <td class="num">${st.fours}</td>
                  <td class="num">${st.sixes}</td>
                  <td class="num">${calcSR(st.runs, st.balls)}</td>
                </tr>
              `;
            }).join("") : `<tr><td colspan="6" class="muted">No batting stats yet</td></tr>`}
          </tbody>
        </table>
        <div class="muted tabular" style="font-size:0.78rem;margin:8px 0 10px;">
          Extras: ${(inn.extras.wides || 0) + (inn.extras.noBalls || 0)} (WD ${inn.extras.wides || 0}, NB ${inn.extras.noBalls || 0}) &bull; CRR ${calcRate(inn.runs, inn.balls)}
        </div>
        <table class="scorecard-table">
          <thead>
            <tr>
              <th>Bowler</th>
              <th class="num">O</th>
              <th class="num">R</th>
              <th class="num">W</th>
              <th class="num">Eco</th>
            </tr>
          </thead>
          <tbody>
            ${bowlers.length ? bowlers.map((name) => {
              const bs = inn.bowlingStats[name];
              return `
                <tr>
                  <td>${esc(name)}</td>
                  <td class="num">${fmtOvers(bs.balls)}</td>
                  <td class="num">${bs.runs}</td>
                  <td class="num" style="color:var(--yellow);">${bs.wickets}</td>
                  <td class="num">${calcEcon(bs.runs, bs.balls)}</td>
                </tr>
              `;
            }).join("") : `<tr><td colspan="5" class="muted">No bowling stats yet</td></tr>`}
          </tbody>
        </table>
      </div>
    `;
  }

  function showScorecardModal(match) {
    const html = `
      <div style="display:flex;justify-content:space-between;align-items:center;">
        <h2 class="modal-title">Live Scorecard</h2>
        <button class="chip" id="sc-modal-close" type="button">Close</button>
      </div>
      ${renderInningsScorecardHTML(match.innings[match.currentInnings])}
      ${match.currentInnings === 1 ? renderInningsScorecardHTML(match.innings[0]) : ""}
    `;
    showModal(html, (root, close) => {
      root.querySelector("#sc-modal-close").addEventListener("click", close);
    });
  }

  function renderSetup() {
    const el = document.getElementById("view-setup");
    if (!el) return;
    const recent = window.GCStorage.getAll().recentTeams || [];
    const overPresets = [1, 2, 3, 5, 6, 8, 10, 12, 20];

    el.innerHTML = `
      <div class="topbar">
        <button class="icon-btn" type="button" data-nav="home" aria-label="Back to Home">
          ${window.GCIcons.get("back")}
        </button>
        <h1 class="topbar-title">New Match</h1>
        <span style="width:32px;height:32px;color:var(--yellow);">${window.GCIcons.get("bat")}</span>
      </div>

      <div class="card">
        <h2 class="card-title">${window.GCIcons.get("stumps")} Teams</h2>
        <div class="grid-2">
          <div class="field">
            <label for="s-team-a">Team A</label>
            <input class="input" id="s-team-a" type="text" maxlength="28" value="${esc(setupDraft.teamA)}" placeholder="Gully Kings">
          </div>
          <div class="field">
            <label for="s-team-b">Team B</label>
            <input class="input" id="s-team-b" type="text" maxlength="28" value="${esc(setupDraft.teamB)}" placeholder="Street XI">
          </div>
        </div>
        ${recent.length ? `
          <div class="row-wrap" style="margin-top:4px;">
            <span class="muted" style="font-size:0.78rem;">Recent:</span>
            ${recent.slice(0, 6).map((t) => `<button class="chip" type="button" data-pick-team="${esc(t)}">${esc(t)}</button>`).join("")}
          </div>
        ` : ""}
      </div>

      <div class="card">
        <h2 class="card-title">${window.GCIcons.get("replay")} Overs &amp; Wickets</h2>
        <div class="field">
          <label for="s-overs">Overs per Innings</label>
          <div class="row-wrap" id="s-over-chips">
            ${overPresets.map((o) => `<button class="chip ${Number(setupDraft.overs) === o ? "active" : ""}" type="button" data-over="${o}">${o}</button>`).join("")}
          </div>
          <input class="input tabular" id="s-overs" type="number" min="1" max="50" value="${esc(setupDraft.overs)}" style="margin-top:8px;">
        </div>
        <div class="field">
          <label for="s-wickets">Wickets per Innings (1–10)</label>
          <input class="input tabular" id="s-wickets" type="number" min="1" max="10" value="${esc(setupDraft.wickets)}">
        </div>
        <div class="field">
          <label>Who Bats First?</label>
          <div class="grid-2">
            <button class="btn ${setupDraft.batFirst === "A" ? "btn-yellow" : "btn-dark"} btn-sm" type="button" id="s-bat-a">${esc(setupDraft.teamA || "Team A")}</button>
            <button class="btn ${setupDraft.batFirst === "B" ? "btn-yellow" : "btn-dark"} btn-sm" type="button" id="s-bat-b">${esc(setupDraft.teamB || "Team B")}</button>
          </div>
        </div>
      </div>

      <div class="card">
        <h2 class="card-title">${window.GCIcons.get("ball")} Players (Optional)</h2>
        <p class="muted" style="margin:0 0 10px;font-size:0.84rem;">Separate names by comma or new line. Leave blank for quick start.</p>
        <div class="field">
          <label for="s-players-a">${esc(setupDraft.teamA || "Team A")} Players</label>
          <textarea class="textarea" id="s-players-a" placeholder="e.g. Rohan, Kabir, Amit, Vicky">${esc(setupDraft.playersA)}</textarea>
        </div>
        <div class="field">
          <label for="s-players-b">${esc(setupDraft.teamB || "Team B")} Players</label>
          <textarea class="textarea" id="s-players-b" placeholder="e.g. Imran, Dev, Sam, Raj">${esc(setupDraft.playersB)}</textarea>
        </div>
      </div>

      <button class="btn btn-yellow btn-lg btn-full" id="s-start" type="button">
        ${window.GCIcons.get("bat")}
        <span>Start Match</span>
      </button>
    `;

    const syncLabels = () => {
      setupDraft.teamA = el.querySelector("#s-team-a").value.trim() || "Team A";
      setupDraft.teamB = el.querySelector("#s-team-b").value.trim() || "Team B";
      el.querySelector("#s-bat-a").textContent = setupDraft.teamA;
      el.querySelector("#s-bat-b").textContent = setupDraft.teamB;
    };

    el.querySelector("#s-team-a").addEventListener("input", syncLabels);
    el.querySelector("#s-team-b").addEventListener("input", syncLabels);
    el.querySelector("#s-players-a").addEventListener("input", (e) => { setupDraft.playersA = e.target.value; });
    el.querySelector("#s-players-b").addEventListener("input", (e) => { setupDraft.playersB = e.target.value; });
    el.querySelector("#s-wickets").addEventListener("input", (e) => { setupDraft.wickets = Number(e.target.value) || 5; });

    el.querySelector("#s-overs").addEventListener("input", (e) => {
      setupDraft.overs = Number(e.target.value) || 5;
      el.querySelectorAll("[data-over]").forEach((c) => {
        c.classList.toggle("active", Number(c.getAttribute("data-over")) === setupDraft.overs);
      });
    });

    el.querySelectorAll("[data-over]").forEach((chip) => {
      chip.addEventListener("click", () => {
        setupDraft.overs = Number(chip.getAttribute("data-over"));
        el.querySelector("#s-overs").value = setupDraft.overs;
        el.querySelectorAll("[data-over]").forEach((c) => c.classList.remove("active"));
        chip.classList.add("active");
      });
    });

    let fillNext = "A";
    el.querySelectorAll("[data-pick-team]").forEach((chip) => {
      chip.addEventListener("click", () => {
        const name = chip.getAttribute("data-pick-team");
        if (fillNext === "A") {
          el.querySelector("#s-team-a").value = name;
          fillNext = "B";
        } else {
          el.querySelector("#s-team-b").value = name;
          fillNext = "A";
        }
        syncLabels();
      });
    });

    const setBat = (side) => {
      setupDraft.batFirst = side;
      el.querySelector("#s-bat-a").className = "btn btn-sm " + (side === "A" ? "btn-yellow" : "btn-dark");
      el.querySelector("#s-bat-b").className = "btn btn-sm " + (side === "B" ? "btn-yellow" : "btn-dark");
    };
    el.querySelector("#s-bat-a").addEventListener("click", () => setBat("A"));
    el.querySelector("#s-bat-b").addEventListener("click", () => setBat("B"));

    el.querySelector("#s-start").addEventListener("click", () => {
      const teamA = el.querySelector("#s-team-a").value.trim() || "Team A";
      const teamB = el.querySelector("#s-team-b").value.trim() || "Team B";
      const overs = Math.min(50, Math.max(1, parseInt(el.querySelector("#s-overs").value, 10) || 5));
      const wickets = Math.min(10, Math.max(1, parseInt(el.querySelector("#s-wickets").value, 10) || 5));
      const playersA = parsePlayers(el.querySelector("#s-players-a").value, teamA.slice(0, 6) + " P", wickets + 1);
      const playersB = parsePlayers(el.querySelector("#s-players-b").value, teamB.slice(0, 6) + " P", wickets + 1);

      const firstA = setupDraft.batFirst === "A";
      const inn1 = makeInnings(firstA ? teamA : teamB, firstA ? teamB : teamA, firstA ? playersA : playersB, firstA ? playersB : playersA);
      const inn2 = makeInnings(firstA ? teamB : teamA, firstA ? teamA : teamB, firstA ? playersB : playersA, firstA ? playersA : playersB);

      ensureBatStat(inn1, inn1.striker);
      ensureBatStat(inn1, inn1.nonStriker);
      ensureBowlStat(inn1, inn1.bowler);

      const startMatch = () => {
        lastCompletedMatch = null;
        lastExtraAdjust = null;
        const match = {
          id: "m_" + Date.now(),
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
          teamA,
          teamB,
          overs,
          maxWickets: wickets,
          playersA,
          playersB,
          currentInnings: 0,
          target: null,
          innings: [inn1, inn2],
          completed: false,
          winner: "",
          resultText: "",
          undoStack: []
        };
        saveMatch(match);
        showToast("Match started!");
        go("scorer");
      };

      const existing = getMatch();
      if (existing && !existing.completed) {
        confirmModal(
          "Replace Live Match?",
          "You have an unfinished match (" + existing.teamA + " vs " + existing.teamB + "). Starting a new match will replace it.",
          "Start New",
          "btn-yellow",
          startMatch
        );
      } else {
        startMatch();
      }
    });
  }

  function finishMatch(match, inn1, inn2) {
    lastExtraAdjust = null;
    match.completed = true;
    if (inn2.runs >= match.target) {
      const wLeft = Math.max(1, match.maxWickets - inn2.wickets);
      match.winner = inn2.battingTeam;
      match.resultText = inn2.battingTeam + " won by " + wLeft + (wLeft === 1 ? " wicket!" : " wickets!");
    } else if (inn1.runs > inn2.runs) {
      const rDiff = inn1.runs - inn2.runs;
      match.winner = inn1.battingTeam;
      match.resultText = inn1.battingTeam + " won by " + rDiff + (rDiff === 1 ? " run!" : " runs!");
    } else {
      match.winner = "Tie";
      match.resultText = "Match Tied!";
    }

    const summary = {
      id: match.id,
      date: match.createdAt,
      teamA: match.teamA,
      teamB: match.teamB,
      overs: match.overs,
      maxWickets: match.maxWickets,
      winner: match.winner,
      resultText: match.resultText,
      innings: match.innings.map((inn) => ({
        battingTeam: inn.battingTeam,
        bowlingTeam: inn.bowlingTeam,
        runs: inn.runs,
        wickets: inn.wickets,
        balls: inn.balls,
        extras: inn.extras,
        battingStats: inn.battingStats,
        bowlingStats: inn.bowlingStats
      }))
    };

    lastCompletedMatch = JSON.parse(JSON.stringify(match));
    window.GCAudio.victory();
    window.GCStorage.addMatch(summary);
    updateHomeBanner();
    renderCompleted(summary);
  }

  function checkInningsOrMatchEnd(match) {
    const inn = match.innings[match.currentInnings];
    const maxBalls = match.overs * 6;
    const allOut = inn.wickets >= match.maxWickets;
    const oversDone = inn.balls >= maxBalls;

    if (match.currentInnings === 0) {
      if (allOut || oversDone) {
        lastExtraAdjust = null;
        match.target = inn.runs + 1;
        match.currentInnings = 1;
        const inn2 = match.innings[1];
        ensureBatStat(inn2, inn2.striker);
        ensureBatStat(inn2, inn2.nonStriker);
        ensureBowlStat(inn2, inn2.bowler);
        saveMatch(match);
        renderScorer();
        showModal(
          `
            <div style="text-align:center;">
              <div style="width:54px;height:54px;color:var(--yellow);margin:0 auto 8px;">${window.GCIcons.get("trophy")}</div>
              <h2 class="modal-title" style="margin-bottom:6px;">Innings Complete!</h2>
              <div style="font-size:1.4rem;font-weight:900;">${esc(inn.battingTeam)}: ${inn.runs}/${inn.wickets}</div>
              <div class="muted" style="margin:6px 0 12px;">(${fmtOvers(inn.balls)} ov)</div>
              <div class="target-banner" style="justify-content:center;font-size:1.15rem;">
                TARGET: ${match.target} RUNS IN ${match.overs} OV
              </div>
              <p class="muted" style="margin:12px 0 14px;">${esc(inn2.battingTeam)} is now batting!</p>
              <button class="btn btn-yellow btn-full" id="m-ok-inn2" type="button">Start 2nd Innings</button>
            </div>
          `,
          (root, close) => root.querySelector("#m-ok-inn2").addEventListener("click", close)
        );
        return true;
      }
    } else {
      const inn1 = match.innings[0];
      const inn2 = match.innings[1];
      if (inn2.runs >= match.target || allOut || oversDone) {
        finishMatch(match, inn1, inn2);
        return true;
      }
    }
    return false;
  }

  /* Prompt ONLY for the next bowler when an over ends */
  function promptNextBowler(match, inn, onDone) {
    const lastBowler = inn.bowler;
    const options = inn.bowlPlayers.slice();

    const applyBowler = (name, close) => {
      const clean = (name || "").trim() || lastBowler || "Bowler 1";
      inn.bowler = clean;
      if (!inn.bowlPlayers.includes(clean)) inn.bowlPlayers.push(clean);
      ensureBowlStat(inn, clean);
      window.GCStorage.addRecentBowler(clean);
      saveMatch(match);
      close();
      if (onDone) onDone();
      else renderScorer();
    };

    showModal(
      `
        <h2 class="modal-title">Next Bowler</h2>
        <div class="muted">Over ${Math.floor(inn.balls / 6)} done. Tap the next bowler:</div>
        <div class="row-wrap">
          ${options.map((p) => `
            <button class="chip chip-pick ${p === lastBowler ? "chip-last" : ""}" type="button" data-pick-bowl="${esc(p)}">
              ${esc(p)}${p === lastBowler ? " (last)" : ""}
            </button>
          `).join("")}
        </div>
        <div class="field" style="margin-bottom:0;">
          <label for="m-new-bowler">Or type a new bowler</label>
          <input class="input" id="m-new-bowler" type="text" placeholder="Bowler name">
        </div>
        <button class="btn btn-yellow btn-full" id="m-save-bowler" type="button">Continue</button>
      `,
      (root, close) => {
        const input = root.querySelector("#m-new-bowler");
        root.querySelectorAll("[data-pick-bowl]").forEach((btn) => {
          btn.addEventListener("click", () => applyBowler(btn.getAttribute("data-pick-bowl"), close));
        });
        root.querySelector("#m-save-bowler").addEventListener("click", () => {
          applyBowler(input.value.trim() || lastBowler, close);
        });
      }
    );
  }

  /* Prompt ONLY for the next batsman after a wicket */
  function promptNextBatsman(match, inn, outSlot, needBowlerAfter) {
    // Available batters: not currently at crease and not already out
    const available = inn.batPlayers.filter((p) => {
      if (p === inn.striker || p === inn.nonStriker) return false;
      const st = inn.battingStats[p];
      return !(st && st.out);
    });
    const suggested = available[0] || ("Batter " + (inn.wickets + 2));

    const applyBatter = (name, close) => {
      const clean = (name || "").trim() || suggested;
      if (outSlot === "nonStriker") inn.nonStriker = clean;
      else inn.striker = clean;
      if (!inn.batPlayers.includes(clean)) inn.batPlayers.push(clean);
      inn.nextBatterIdx += 1;
      ensureBatStat(inn, clean);
      saveMatch(match);
      close();
      renderScorer();
      if (needBowlerAfter) promptNextBowler(match, inn);
    };

    showModal(
      `
        <h2 class="modal-title" style="color:var(--red);">Next Batsman</h2>
        <div class="muted">Wicket recorded! Tap the next batsman:</div>
        ${available.length ? `
          <div class="row-wrap">
            ${available.map((p) => `<button class="chip chip-pick" type="button" data-pick-bat="${esc(p)}">${esc(p)}</button>`).join("")}
          </div>
        ` : ""}
        <div class="field" style="margin-bottom:0;">
          <label for="m-new-bat">Or type batsman name</label>
          <input class="input" id="m-new-bat" type="text" placeholder="${esc(suggested)}" value="${available.length ? "" : esc(suggested)}">
        </div>
        <button class="btn btn-yellow btn-full" id="m-save-bat" type="button">Continue</button>
      `,
      (root, close) => {
        const input = root.querySelector("#m-new-bat");
        root.querySelectorAll("[data-pick-bat]").forEach((btn) => {
          btn.addEventListener("click", () => applyBatter(btn.getAttribute("data-pick-bat"), close));
        });
        root.querySelector("#m-save-bat").addEventListener("click", () => {
          applyBatter(input.value.trim() || suggested, close);
        });
      }
    );
  }

  /* 1-TAP: Score 0–6 legal runs */
  function recordRun(runs) {
    const match = getMatch();
    if (!match || match.completed) return;
    lastExtraAdjust = null;
    pushUndo(match);
    const inn = match.innings[match.currentInnings];
    const bStat = ensureBatStat(inn, inn.striker);
    const boStat = ensureBowlStat(inn, inn.bowler);

    inn.runs += runs;
    inn.balls += 1;
    bStat.runs += runs;
    bStat.balls += 1;
    if (runs === 4) bStat.fours += 1;
    if (runs === 6) bStat.sixes += 1;
    boStat.runs += runs;
    boStat.balls += 1;

    inn.overLog.push(String(runs));
    inn.allBalls.push({ t: "R", r: runs, label: String(runs) });

    window.GCAudio.run(runs);
    if (runs === 4) showToast("FOUR!");
    if (runs === 6) showToast("SIX!");

    if (runs % 2 === 1) swapStrike(inn);

    const endOfOver = inn.balls > 0 && inn.balls % 6 === 0;
    if (endOfOver) {
      swapStrike(inn);
      inn.overLog = [];
    }

    if (checkInningsOrMatchEnd(match)) return;
    saveMatch(match);
    renderScorer();
    if (endOfOver) promptNextBowler(match, inn);
  }

  /* 1-TAP: Instant Wide (+1, non-legal) */
  function recordWide() {
    const match = getMatch();
    if (!match || match.completed) return;
    pushUndo(match);
    const inn = match.innings[match.currentInnings];
    const boStat = ensureBowlStat(inn, inn.bowler);

    inn.runs += 1;
    inn.extras.wides += 1;
    boStat.runs += 1;
    inn.overLog.push("WD");
    inn.allBalls.push({ t: "WD", r: 1, extra: 0, label: "WD" });
    lastExtraAdjust = { kind: "WD", extra: 0 };

    window.GCAudio.wide();
    if (checkInningsOrMatchEnd(match)) return;
    saveMatch(match);
    renderScorer();
  }

  /* 1-TAP: Instant No Ball (+1, non-legal) */
  function recordNoBall() {
    const match = getMatch();
    if (!match || match.completed) return;
    pushUndo(match);
    const inn = match.innings[match.currentInnings];
    const boStat = ensureBowlStat(inn, inn.bowler);

    inn.runs += 1;
    inn.extras.noBalls += 1;
    boStat.runs += 1;
    inn.overLog.push("NB");
    inn.allBalls.push({ t: "NB", r: 1, extra: 0, label: "NB" });
    lastExtraAdjust = { kind: "NB", extra: 0 };

    window.GCAudio.noBall();
    if (checkInningsOrMatchEnd(match)) return;
    saveMatch(match);
    renderScorer();
  }

  /* Optional 1-tap inline adjust for extra runs on the JUST-logged WD or NB (keeps 1-tap Undo intact!) */
  function adjustLastExtra(extraRuns) {
    const match = getMatch();
    if (!match || match.completed || !lastExtraAdjust) return;
    const inn = match.innings[match.currentInnings];
    const lastEv = inn.allBalls[inn.allBalls.length - 1];
    if (!lastEv || lastEv.t !== lastExtraAdjust.kind) {
      lastExtraAdjust = null;
      renderScorer();
      return;
    }

    const prevExtra = lastEv.extra || 0;
    const delta = extraRuns - prevExtra;
    if (delta === 0) return;

    const boStat = ensureBowlStat(inn, inn.bowler);
    inn.runs += delta;
    boStat.runs += delta;

    if (lastEv.t === "WD") {
      inn.extras.wides += delta;
      lastEv.label = extraRuns ? "WD+" + extraRuns : "WD";
    } else {
      const bStat = ensureBatStat(inn, inn.striker);
      bStat.runs += delta;
      if (prevExtra === 4) bStat.fours = Math.max(0, bStat.fours - 1);
      if (prevExtra === 6) bStat.sixes = Math.max(0, bStat.sixes - 1);
      if (extraRuns === 4) bStat.fours += 1;
      if (extraRuns === 6) bStat.sixes += 1;
      lastEv.label = extraRuns ? "NB+" + extraRuns : "NB";
    }

    if ((prevExtra % 2 === 1) !== (extraRuns % 2 === 1)) {
      swapStrike(inn);
    }

    lastEv.extra = extraRuns;
    lastEv.r = 1 + extraRuns;
    if (inn.overLog.length) inn.overLog[inn.overLog.length - 1] = lastEv.label;
    lastExtraAdjust = { kind: lastEv.t, extra: extraRuns };

    window.GCAudio.run(extraRuns);
    if (checkInningsOrMatchEnd(match)) return;
    saveMatch(match);
    renderScorer();
  }

  /* 1-TAP: Instant Wicket -> updates everything immediately, then asks ONLY for next batsman */
  function recordWicket() {
    const match = getMatch();
    if (!match || match.completed) return;
    lastExtraAdjust = null;
    pushUndo(match);

    const inn = match.innings[match.currentInnings];
    const outName = inn.striker;
    const bStat = ensureBatStat(inn, outName);
    const boStat = ensureBowlStat(inn, inn.bowler);

    inn.wickets += 1;
    inn.balls += 1;
    bStat.balls += 1;
    bStat.out = true;
    boStat.balls += 1;
    boStat.wickets += 1;

    inn.overLog.push("W");
    inn.allBalls.push({ t: "W", r: 0, label: "W" });
    inn.fallOfWickets.push(inn.runs + "/" + inn.wickets + " (" + outName + ")");

    const endOfOver = inn.balls > 0 && inn.balls % 6 === 0;
    let outSlot = "striker";
    if (endOfOver) {
      swapStrike(inn);
      // After end-of-over swap, the dismissed striker moved into the nonStriker slot
      outSlot = "nonStriker";
      inn.overLog = [];
    }

    window.GCAudio.wicket();
    if (checkInningsOrMatchEnd(match)) return;
    saveMatch(match);
    renderScorer();
    promptNextBatsman(match, inn, outSlot, endOfOver);
  }

  function undoLast() {
    lastExtraAdjust = null;
    let match = getMatch();
    // Support undoing even immediately after a match completes
    if ((!match || match.completed) && lastCompletedMatch && lastCompletedMatch.undoStack && lastCompletedMatch.undoStack.length) {
      window.GCStorage.deleteMatch(lastCompletedMatch.id);
      match = lastCompletedMatch;
      lastCompletedMatch = null;
    }
    if (!match || !match.undoStack || !match.undoStack.length) {
      showToast("Nothing to undo");
      return;
    }
    const prev = JSON.parse(match.undoStack.pop());
    match.currentInnings = prev.currentInnings;
    match.target = prev.target;
    match.innings = prev.innings;
    match.completed = prev.completed;
    match.resultText = prev.resultText;
    match.winner = prev.winner;
    window.GCAudio.undo();
    saveMatch(match);
    renderScorer();
    showToast("Undid last ball");
  }

  function renderCompleted(summary) {
    const el = document.getElementById("view-scorer");
    if (!el) return;
    const canUndo = !!(lastCompletedMatch && lastCompletedMatch.undoStack && lastCompletedMatch.undoStack.length);

    el.innerHTML = `
      <div class="topbar">
        <button class="icon-btn" type="button" data-nav="home" aria-label="Home">
          ${window.GCIcons.get("back")}
        </button>
        <h1 class="topbar-title">Match Complete</h1>
      </div>

      <div class="card" style="text-align:center;border-color:var(--yellow);">
        <div style="width:68px;height:68px;color:var(--yellow);margin:0 auto 8px;">${window.GCIcons.get("trophy")}</div>
        <div style="font-size:1.55rem;font-weight:900;color:var(--yellow);">${esc(summary.resultText)}</div>
        <div class="muted" style="margin-top:4px;">Saved to History</div>
      </div>

      ${summary.innings.map((inn) => renderInningsScorecardHTML(inn)).join("")}

      ${canUndo ? `
        <button class="btn btn-dark btn-sm btn-full" id="sc-undo-finish" type="button">
          ${window.GCIcons.get("undo")}
          <span>Undo Last Ball</span>
        </button>
      ` : ""}

      <div class="grid-2">
        <button class="btn btn-green" type="button" data-nav="history">
          ${window.GCIcons.get("history")}
          <span>History</span>
        </button>
        <button class="btn btn-yellow" type="button" data-nav="setup">
          ${window.GCIcons.get("bat")}
          <span>New Match</span>
        </button>
      </div>
    `;

    const undoBtn = el.querySelector("#sc-undo-finish");
    if (undoBtn) undoBtn.addEventListener("click", undoLast);
  }

  function renderScorer() {
    const el = document.getElementById("view-scorer");
    if (!el) return;
    const match = getMatch();
    if (!match) {
      go("setup");
      return;
    }

    const inn = match.innings[match.currentInnings];
    const sStat = ensureBatStat(inn, inn.striker);
    const nsStat = ensureBatStat(inn, inn.nonStriker);
    const bStat = ensureBowlStat(inn, inn.bowler);
    const crr = calcRate(inn.runs, inn.balls);
    const maxBalls = match.overs * 6;
    const ballsLeft = Math.max(0, maxBalls - inn.balls);
    const runsNeeded = match.target ? Math.max(0, match.target - inn.runs) : 0;
    const rrr = match.target && ballsLeft ? (runsNeeded / (ballsLeft / 6)).toFixed(2) : "0.00";

    const showAdjust = lastExtraAdjust && inn.allBalls.length && inn.allBalls[inn.allBalls.length - 1].t === lastExtraAdjust.kind;
    const adjustHTML = showAdjust
      ? lastExtraAdjust.kind === "WD"
        ? `<div class="last-ball-bar">
             <strong>Wide + extra?</strong>
             <div class="row-wrap" style="gap:6px;">
               ${[0, 1, 2, 4].map((x) => `<button class="chip ${lastExtraAdjust.extra === x ? "active" : ""}" type="button" data-adj="${x}">WD${x ? "+" + x : ""}</button>`).join("")}
             </div>
           </div>`
        : `<div class="last-ball-bar">
             <strong>NB bat runs?</strong>
             <div class="row-wrap" style="gap:6px;">
               ${[0, 1, 2, 3, 4, 6].map((x) => `<button class="chip ${lastExtraAdjust.extra === x ? "active" : ""}" type="button" data-adj="${x}">NB${x ? "+" + x : ""}</button>`).join("")}
             </div>
           </div>`
      : "";

    el.innerHTML = `
      <div class="topbar">
        <button class="icon-btn" type="button" data-nav="home" aria-label="Home">
          ${window.GCIcons.get("back")}
        </button>
        <h1 class="topbar-title" style="font-size:1.05rem;">${esc(match.teamA)} vs ${esc(match.teamB)}</h1>
        <button class="icon-btn" type="button" id="sc-scorecard-btn" title="Live Scorecard" aria-label="Open Scorecard">
          ${window.GCIcons.get("list")}
        </button>
        <button class="icon-btn" type="button" data-nav="review" title="Umpire Review" aria-label="Open Umpire Review">
          ${window.GCIcons.get("camera")}
        </button>
      </div>

      <div class="scoreboard">
        <div class="score-top">
          <div class="score-team">${esc(inn.battingTeam)}</div>
          <span class="topbar-badge">${match.currentInnings === 0 ? "1st Inn" : "2nd Inn"}</span>
        </div>
        <div class="score-top" style="margin-top:6px;">
          <div class="score-big tabular">${inn.runs}/${inn.wickets}</div>
          <div class="score-overs tabular">${fmtOvers(inn.balls)} / ${match.overs} ov</div>
        </div>
        <div class="score-stats">
          <div class="stat-pill tabular">CRR<span>${crr}</span></div>
          <div class="stat-pill tabular">WD<span>${inn.extras.wides}</span></div>
          <div class="stat-pill tabular">NB<span>${inn.extras.noBalls}</span></div>
          <div class="stat-pill tabular">Wkt Left<span>${Math.max(0, match.maxWickets - inn.wickets)}</span></div>
        </div>
        ${match.target ? `
          <div class="target-banner tabular">
            <span>TARGET: ${match.target}</span>
            <span>Need ${runsNeeded} off ${ballsLeft}b</span>
            <span>RRR: ${rrr}</span>
          </div>
        ` : ""}
      </div>

      <div class="creases-box">
        <div class="player-pill striker" id="sc-swap-card" role="button" tabindex="0">
          <div class="player-pill-top">
            <div class="player-name">${esc(inn.striker)} *</div>
            <div class="player-score tabular">${sStat.runs}(${sStat.balls})</div>
          </div>
          <div class="player-pill-sub tabular">
            <span>4s:${sStat.fours} 6s:${sStat.sixes}</span>
            <span>SR ${calcSR(sStat.runs, sStat.balls)}</span>
          </div>
        </div>
        <div class="player-pill">
          <div class="player-pill-top">
            <div class="player-name">${esc(inn.nonStriker)}</div>
            <div class="player-score tabular">${nsStat.runs}(${nsStat.balls})</div>
          </div>
          <div class="player-pill-sub tabular">
            <span>4s:${nsStat.fours} 6s:${nsStat.sixes}</span>
            <span>SR ${calcSR(nsStat.runs, nsStat.balls)}</span>
          </div>
        </div>
      </div>

      <div class="card" style="padding:10px 12px;">
        <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:6px;">
          <div style="font-weight:900;font-size:0.9rem;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">
            Bowler: <span style="color:var(--yellow);">${esc(inn.bowler)}</span>
            <span class="muted tabular" style="margin-left:6px;">${bStat.wickets}/${bStat.runs} (${fmtOvers(bStat.balls)}) &bull; Eco ${calcEcon(bStat.runs, bStat.balls)}</span>
          </div>
          <button class="chip" id="sc-change-bowl" type="button" style="min-height:34px;padding:4px 10px;font-size:0.78rem;">Change</button>
        </div>
        <div class="over-strip" aria-label="This over">
          <span class="muted" style="font-size:0.78rem;flex-shrink:0;">Over:</span>
          ${inn.overLog.length
            ? inn.overLog.map((b) => {
                const cls = b === "W" ? "b-W" : b.startsWith("WD") ? "b-WD" : b.startsWith("NB") ? "b-NB" : "b-" + b;
                return `<span class="ball-dot ${cls} tabular">${esc(b)}</span>`;
              }).join("")
            : `<span class="muted" style="font-size:0.82rem;">No balls yet</span>`
          }
        </div>
      </div>

      ${adjustHTML}

      <div class="run-pad" aria-label="Score runs">
        <button class="btn btn-dark run-btn tabular" type="button" data-run="0">0<small>DOT</small></button>
        <button class="btn btn-green run-btn tabular" type="button" data-run="1">1</button>
        <button class="btn btn-green run-btn tabular" type="button" data-run="2">2</button>
        <button class="btn btn-green run-btn tabular" type="button" data-run="3">3</button>
        <button class="btn btn-blue run-btn tabular" type="button" data-run="4">4<small>FOUR</small></button>
        <button class="btn btn-dark run-btn tabular" type="button" data-run="5">5</button>
        <button class="btn btn-yellow run-btn tabular" type="button" data-run="6">6<small>SIX</small></button>
        <button class="btn btn-dark run-btn" type="button" id="sc-swap" title="Swap strike">
          <span style="width:26px;height:26px;display:inline-flex;">${window.GCIcons.get("swap")}</span>
          <small>SWAP</small>
        </button>
      </div>

      <div class="extras-pad">
        <button class="btn btn-orange" type="button" id="sc-wide">
          ${window.GCIcons.get("umpireHand")}
          <span>Wide</span>
        </button>
        <button class="btn btn-orange" type="button" id="sc-nb">
          ${window.GCIcons.get("ball")}
          <span>No Ball</span>
        </button>
        <button class="btn btn-red" type="button" id="sc-wicket">
          ${window.GCIcons.get("stumps")}
          <span>Wicket</span>
        </button>
      </div>

      <div class="grid-2">
        <button class="btn btn-dark btn-sm" type="button" id="sc-undo">
          ${window.GCIcons.get("undo")}
          <span>Undo</span>
        </button>
        <button class="btn btn-dark btn-sm" type="button" id="sc-end">
          ${window.GCIcons.get("flag")}
          <span>${match.currentInnings === 0 ? "Declare Inn" : "End Match"}</span>
        </button>
      </div>
    `;

    el.querySelector("#sc-scorecard-btn").addEventListener("click", () => showScorecardModal(match));
    el.querySelectorAll("[data-run]").forEach((btn) => {
      btn.addEventListener("click", () => recordRun(Number(btn.getAttribute("data-run"))));
    });
    el.querySelectorAll("[data-adj]").forEach((btn) => {
      btn.addEventListener("click", () => adjustLastExtra(Number(btn.getAttribute("data-adj"))));
    });

    const doSwap = () => {
      lastExtraAdjust = null;
      pushUndo(match);
      swapStrike(inn);
      saveMatch(match);
      renderScorer();
    };
    el.querySelector("#sc-swap").addEventListener("click", doSwap);
    el.querySelector("#sc-swap-card").addEventListener("click", doSwap);
    el.querySelector("#sc-wide").addEventListener("click", recordWide);
    el.querySelector("#sc-nb").addEventListener("click", recordNoBall);
    el.querySelector("#sc-wicket").addEventListener("click", recordWicket);
    el.querySelector("#sc-undo").addEventListener("click", undoLast);
    el.querySelector("#sc-change-bowl").addEventListener("click", () => promptNextBowler(match, inn));
    el.querySelector("#sc-end").addEventListener("click", () => {
      if (match.currentInnings === 0) {
        confirmModal(
          "Declare 1st Innings?",
          inn.battingTeam + " finishes on " + inn.runs + "/" + inn.wickets + ". Target will be " + (inn.runs + 1) + ".",
          "Declare",
          "btn-yellow",
          () => {
            lastExtraAdjust = null;
            pushUndo(match);
            match.target = inn.runs + 1;
            match.currentInnings = 1;
            const inn2 = match.innings[1];
            ensureBatStat(inn2, inn2.striker);
            ensureBatStat(inn2, inn2.nonStriker);
            ensureBowlStat(inn2, inn2.bowler);
            saveMatch(match);
            renderScorer();
          }
        );
      } else {
        confirmModal(
          "Finish Match Now?",
          "Save current scores to History and end the match?",
          "Finish Match",
          "btn-red",
          () => finishMatch(match, match.innings[0], match.innings[1])
        );
      }
    });
  }

  window.GCApp.registerView("setup", { onShow: renderSetup });
  window.GCApp.registerView("scorer", { onShow: renderScorer });

  return { renderSetup, renderScorer, fmtOvers, calcRate, calcEcon, calcSR };
})();
