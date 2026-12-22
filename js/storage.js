/* Gully Cricket PWA — Local Device Storage (Zero Server, Auto-Save) */
window.GCStorage = (function () {
  const KEY = "gully_cricket_v1";

  const DEFAULT_CALIBRATION = {
    crease: { x1: 0.14, y1: 0.72, x2: 0.86, y2: 0.72 },
    wideLeft: { x1: 0.30, y1: 0.20, x2: 0.22, y2: 0.88 },
    wideRight: { x1: 0.70, y1: 0.20, x2: 0.78, y2: 0.88 },
    showStumpsGuide: true,
    showOverlay: true
  };

  const DEFAULT_SETTINGS = {
    sound: true,
    unit: "kmh",
    defaultDistance: 18.9,
    fileFps: 30,
    realFps: 120
  };

  function defaults() {
    return {
      settings: Object.assign({}, DEFAULT_SETTINGS),
      calibration: JSON.parse(JSON.stringify(DEFAULT_CALIBRATION)),
      activeMatch: null,
      matches: [],
      bowlerSpeeds: [],
      recentTeams: ["Gully Kings", "Street XI"],
      recentBowlers: []
    };
  }

  let cache = null;

  function load() {
    if (cache) return cache;
    try {
      const raw = localStorage.getItem(KEY);
      if (!raw) {
        cache = defaults();
        return cache;
      }
      const parsed = JSON.parse(raw);
      const base = defaults();
      cache = {
        settings: Object.assign({}, base.settings, parsed.settings || {}),
        calibration: Object.assign(
          {},
          base.calibration,
          parsed.calibration || {},
          {
            crease: Object.assign({}, base.calibration.crease, (parsed.calibration && parsed.calibration.crease) || {}),
            wideLeft: Object.assign({}, base.calibration.wideLeft, (parsed.calibration && parsed.calibration.wideLeft) || {}),
            wideRight: Object.assign({}, base.calibration.wideRight, (parsed.calibration && parsed.calibration.wideRight) || {})
          }
        ),
        activeMatch: parsed.activeMatch || null,
        matches: Array.isArray(parsed.matches) ? parsed.matches : [],
        bowlerSpeeds: Array.isArray(parsed.bowlerSpeeds) ? parsed.bowlerSpeeds : [],
        recentTeams: Array.isArray(parsed.recentTeams) ? parsed.recentTeams : base.recentTeams,
        recentBowlers: Array.isArray(parsed.recentBowlers) ? parsed.recentBowlers : []
      };
      return cache;
    } catch (e) {
      cache = defaults();
      return cache;
    }
  }

  function save() {
    try {
      localStorage.setItem(KEY, JSON.stringify(load()));
      return true;
    } catch (e) {
      return false;
    }
  }

  return {
    DEFAULT_CALIBRATION,
    DEFAULT_SETTINGS,

    getAll: load,

    getSettings: () => load().settings,
    updateSettings(patch) {
      Object.assign(load().settings, patch);
      save();
      return load().settings;
    },

    getCalibration: () => load().calibration,
    saveCalibration(cal) {
      load().calibration = JSON.parse(JSON.stringify(cal));
      save();
    },
    resetCalibration() {
      load().calibration = JSON.parse(JSON.stringify(DEFAULT_CALIBRATION));
      save();
      return load().calibration;
    },

    getActiveMatch: () => load().activeMatch,
    setActiveMatch(match) {
      load().activeMatch = match;
      save();
    },

    addMatch(summary) {
      const db = load();
      db.matches.unshift(summary);
      if (db.matches.length > 100) db.matches.length = 100;
      db.activeMatch = null;
      [summary.teamA, summary.teamB].forEach((t) => {
        if (t && !db.recentTeams.includes(t)) db.recentTeams.unshift(t);
      });
      if (db.recentTeams.length > 12) db.recentTeams.length = 12;
      save();
    },

    deleteMatch(id) {
      const db = load();
      db.matches = db.matches.filter((m) => m.id !== id);
      save();
    },

    getMatches: () => load().matches,

    getBowlerSpeeds() {
      return load().bowlerSpeeds.slice().sort((a, b) => b.bestKmh - a.bestKmh);
    },

    saveBowlerSpeed(entry) {
      const db = load();
      const cleanName = (entry.name || "Unknown").trim() || "Unknown";
      const key = cleanName.toLowerCase();
      const existing = db.bowlerSpeeds.find((b) => b.name.toLowerCase() === key);
      let isNewBest = false;
      if (existing) {
        existing.count = (existing.count || 1) + 1;
        existing.lastKmh = entry.kmh;
        existing.lastMph = entry.mph;
        existing.lastDate = entry.date;
        if (entry.kmh > existing.bestKmh) {
          existing.name = cleanName;
          existing.bestKmh = entry.kmh;
          existing.bestMph = entry.mph;
          existing.distance = entry.distance;
          existing.realFps = entry.realFps;
          existing.fileFps = entry.fileFps;
          existing.framesBetween = entry.framesBetween;
          existing.timeSec = entry.timeSec;
          existing.date = entry.date;
          isNewBest = true;
        }
      } else {
        db.bowlerSpeeds.push({
          id: "sp_" + Date.now() + "_" + Math.floor(Math.random() * 999),
          name: cleanName,
          bestKmh: entry.kmh,
          bestMph: entry.mph,
          lastKmh: entry.kmh,
          lastMph: entry.mph,
          distance: entry.distance,
          realFps: entry.realFps,
          fileFps: entry.fileFps,
          framesBetween: entry.framesBetween,
          timeSec: entry.timeSec,
          date: entry.date,
          lastDate: entry.date,
          count: 1
        });
        isNewBest = true;
      }

      if (!db.recentBowlers.some((n) => n.toLowerCase() === key)) {
        db.recentBowlers.unshift(cleanName);
        if (db.recentBowlers.length > 20) db.recentBowlers.length = 20;
      }
      save();
      return { isNewBest, name: cleanName };
    },

    deleteBowlerSpeed(id) {
      const db = load();
      db.bowlerSpeeds = db.bowlerSpeeds.filter((b) => b.id !== id);
      save();
    },

    getRecentBowlers: () => load().recentBowlers.slice(),
    addRecentBowler(name) {
      const clean = (name || "").trim();
      if (!clean) return;
      const db = load();
      if (!db.recentBowlers.some((n) => n.toLowerCase() === clean.toLowerCase())) {
        db.recentBowlers.unshift(clean);
        if (db.recentBowlers.length > 20) db.recentBowlers.length = 20;
        save();
      }
    },

    resetAll() {
      cache = defaults();
      try {
        localStorage.removeItem(KEY);
      } catch (e) {}
      return cache;
    }
  };
})();
