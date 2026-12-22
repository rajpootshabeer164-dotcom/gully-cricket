# Gully Cricket PWA

Offline-first street cricket scorer, slow-motion umpire review, and bowling speed meter built with **plain HTML, CSS, and JavaScript only** (no server, no login, no uploads, no CDN).

## Features
- **Live Scorer**: Team/player setup, overs, runs `0–6`, Wide, No Ball, Wicket (manual dismissal), Undo, strike swap, CRR, RRR, Target, and auto-save.
- **Pitch Line Calibration**: Camera view with draggable popping crease and wide lines saved locally (with a reference grid fallback if camera access is blocked).
- **Umpire Review**: Record a ball or import a phone slow-motion video, set File FPS & Real Capture FPS, frame-by-frame stepping, `0.1x–1x` playback, pinch zoom, locked calibration line overlay, and full-screen animated umpire signal cards (`NO BALL`, `WIDE`, `OUT`, `NOT OUT`). No automatic LBW.
- **Speed Meter**: Mark Release and Arrival frames, enter distance (default `18.9 m`), calculates `time = frames / real capture FPS`, shows `km/h` and `mph` with an animated needle gauge, and saves best speeds per bowler.
- **History & Settings**: Past matches, fastest bowlers leaderboard, sound toggle, speed unit toggle, default distance, and two-step data reset.
- **Fully Offline**: Service worker precaches every bundled file after first load.

## Host Free on GitHub Pages (HTTPS required for Camera & Install)
1. Create a new public repository on GitHub (for example, `gully-cricket`).
2. Upload **all** files and folders from this folder (`index.html`, `manifest.json`, `sw.js`, `css/`, `js/`, `icons/`).
3. Open your repository **Settings → Pages**.
4. Under **Build and deployment**, select **Deploy from a branch**, pick `main` and `/ (root)`, then click **Save**.
5. Wait ~1 minute and open your URL: `https://<your-username>.github.io/gully-cricket/`.

## Install on Android Chrome
1. Open your GitHub Pages URL in **Google Chrome** on Android.
2. Wait 2 seconds for the app to cache for offline use (home badge shows **Ready Offline**).
3. Tap Chrome's **⋮** menu → **Add to Home screen** / **Install app** → **Install**.
4. Launch **Gully Cricket** from your home screen — it now works **100% offline** in fullscreen mode!
   - When you open Calibrate or Review for the first time, tap **Allow** when Chrome asks for Camera permission.
