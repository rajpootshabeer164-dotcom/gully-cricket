/* Gully Cricket PWA — Custom Flat SVG Icons, Umpire Signal Figures & Splash Art */
window.GCIcons = (function () {
  const icons = {
    bat: `<svg viewBox="0 0 64 64" fill="none" aria-hidden="true">
      <path d="M40 8L48 16L39 25L31 17L40 8Z" fill="#0B3D2E" stroke="currentColor" stroke-width="3" stroke-linejoin="round"/>
      <rect x="40" y="6" width="12" height="6" rx="3" transform="rotate(45 40 6)" fill="currentColor"/>
      <path d="M31 19L45 33L24 54C21 57 16 57 13 54L10 51C7 48 7 43 10 40L31 19Z" fill="currentColor"/>
      <path d="M27 29L35 37L20 52L12 44L27 29Z" fill="#0B3D2E" opacity="0.22"/>
      <circle cx="48" cy="48" r="8" fill="#FF4D4D" stroke="#0B3D2E" stroke-width="3"/>
    </svg>`,

    ball: `<svg viewBox="0 0 64 64" fill="none" aria-hidden="true">
      <circle cx="32" cy="32" r="24" fill="#FF4D4D" stroke="#0B3D2E" stroke-width="4"/>
      <path d="M14 19Q32 32 50 45" stroke="#FFFFFF" stroke-width="4" stroke-linecap="round" stroke-dasharray="5 5"/>
      <path d="M18 14Q36 27 54 40" stroke="#FFE2E2" stroke-width="2.5" stroke-linecap="round" stroke-dasharray="4 6"/>
      <circle cx="22" cy="24" r="4" fill="#FF9494"/>
    </svg>`,

    stumps: `<svg viewBox="0 0 64 64" fill="none" aria-hidden="true">
      <rect x="14" y="16" width="8" height="40" rx="4" fill="currentColor"/>
      <rect x="28" y="14" width="8" height="42" rx="4" fill="currentColor"/>
      <rect x="42" y="16" width="8" height="40" rx="4" fill="currentColor"/>
      <rect x="14" y="11" width="17" height="5.5" rx="2.75" fill="#FF8A34"/>
      <rect x="33" y="11" width="17" height="5.5" rx="2.75" fill="#FF8A34"/>
      <rect x="8" y="54" width="48" height="5" rx="2.5" fill="currentColor" opacity="0.65"/>
    </svg>`,

    camera: `<svg viewBox="0 0 64 64" fill="none" aria-hidden="true">
      <path d="M22 14L26 10H38L42 14H52C55.3 14 58 16.7 58 20V46C58 49.3 55.3 52 52 52H12C8.7 52 6 49.3 6 46V20C6 16.7 8.7 14 12 14H22Z" fill="currentColor"/>
      <circle cx="32" cy="33" r="13" fill="#0B3D2E"/>
      <circle cx="32" cy="33" r="8" fill="#2D9CFF"/>
      <circle cx="29" cy="30" r="2.5" fill="#FFFFFF"/>
      <rect x="44" y="19" width="7" height="4.5" rx="2" fill="#FFC928"/>
    </svg>`,

    speedMeter: `<svg viewBox="0 0 64 64" fill="none" aria-hidden="true">
      <path d="M10 44A22 22 0 1 1 54 44" stroke="currentColor" stroke-width="7" stroke-linecap="round"/>
      <path d="M32 14A22 22 0 0 1 54 36" stroke="#FF4D4D" stroke-width="7" stroke-linecap="round"/>
      <path d="M12 30A22 22 0 0 1 32 14" stroke="#FFC928" stroke-width="7" stroke-linecap="round"/>
      <line x1="32" y1="42" x2="46" y2="24" stroke="currentColor" stroke-width="5" stroke-linecap="round"/>
      <circle cx="32" cy="42" r="6" fill="currentColor"/>
      <rect x="16" y="49" width="32" height="5" rx="2.5" fill="currentColor" opacity="0.6"/>
    </svg>`,

    umpireHand: `<svg viewBox="0 0 64 64" fill="none" aria-hidden="true">
      <rect x="27" y="6" width="10" height="28" rx="5" fill="currentColor"/>
      <rect x="16" y="25" width="32" height="26" rx="10" fill="currentColor"/>
      <rect x="16" y="24" width="9" height="16" rx="4.5" fill="currentColor" stroke="#0B3D2E" stroke-width="2"/>
      <rect x="36" y="22" width="12" height="14" rx="5" fill="currentColor" stroke="#0B3D2E" stroke-width="2"/>
      <rect x="22" y="48" width="20" height="10" rx="4" fill="#FFC928"/>
    </svg>`,

    replay: `<svg viewBox="0 0 64 64" fill="none" aria-hidden="true">
      <path d="M32 12A20 20 0 1 1 14 41" stroke="currentColor" stroke-width="6.5" stroke-linecap="round"/>
      <polygon points="10,18 28,18 19,4" transform="rotate(-118 22 16)" fill="currentColor"/>
      <polygon points="27,23 44,32 27,41" fill="currentColor"/>
    </svg>`,

    settings: `<svg viewBox="0 0 64 64" fill="none" aria-hidden="true">
      <path d="M27 6H37L39 14C41.5 14.8 43.8 16.1 45.8 17.8L53 15L58 23.6L52 29C52.3 31 52.3 33 52 35L58 40.4L53 49L45.8 46.2C43.8 47.9 41.5 49.2 39 50L37 58H27L25 50C22.5 49.2 20.2 47.9 18.2 46.2L11 49L6 40.4L12 35C11.7 33 11.7 31 12 29L6 23.6L11 15L18.2 17.8C20.2 16.1 22.5 14.8 25 14L27 6Z" fill="currentColor"/>
      <circle cx="32" cy="32" r="10" fill="#0B3D2E"/>
      <circle cx="32" cy="32" r="5" fill="#FFC928"/>
    </svg>`,

    history: `<svg viewBox="0 0 64 64" fill="none" aria-hidden="true">
      <circle cx="32" cy="32" r="24" stroke="currentColor" stroke-width="6.5"/>
      <line x1="32" y1="18" x2="32" y2="33" stroke="currentColor" stroke-width="6" stroke-linecap="round"/>
      <line x1="32" y1="33" x2="43" y2="39" stroke="#FFC928" stroke-width="6" stroke-linecap="round"/>
      <circle cx="32" cy="32" r="4" fill="currentColor"/>
    </svg>`,

    trophy: `<svg viewBox="0 0 64 64" fill="none" aria-hidden="true">
      <path d="M18 10H46V26C46 34.8 39.7 42 32 42C24.3 42 18 34.8 18 26V10Z" fill="currentColor"/>
      <path d="M18 15H10C10 24 13 29 19 29" stroke="currentColor" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>
      <path d="M46 15H54C54 24 51 29 45 29" stroke="currentColor" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>
      <rect x="27" y="40" width="10" height="10" fill="currentColor"/>
      <rect x="18" y="49" width="28" height="8" rx="4" fill="currentColor"/>
    </svg>`,

    back: `<svg viewBox="0 0 32 32" fill="none" aria-hidden="true">
      <path d="M20 7L10 16L20 25" stroke="currentColor" stroke-width="4.5" stroke-linecap="round" stroke-linejoin="round"/>
    </svg>`,

    undo: `<svg viewBox="0 0 32 32" fill="none" aria-hidden="true">
      <path d="M10 13H20A7 7 0 1 1 20 27H13" stroke="currentColor" stroke-width="3.6" stroke-linecap="round" stroke-linejoin="round"/>
      <path d="M13 7L7 13L13 19" stroke="currentColor" stroke-width="3.6" stroke-linecap="round" stroke-linejoin="round"/>
    </svg>`,

    swap: `<svg viewBox="0 0 32 32" fill="none" aria-hidden="true">
      <path d="M6 11H24M20 6L26 11L20 16" stroke="currentColor" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"/>
      <path d="M26 21H8M12 16L6 21L12 26" stroke="currentColor" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"/>
    </svg>`,

    play: `<svg viewBox="0 0 32 32" fill="none" aria-hidden="true"><polygon points="9,6 26,16 9,26" fill="currentColor"/></svg>`,
    pause: `<svg viewBox="0 0 32 32" fill="none" aria-hidden="true"><rect x="7" y="6" width="6.5" height="20" rx="2" fill="currentColor"/><rect x="18.5" y="6" width="6.5" height="20" rx="2" fill="currentColor"/></svg>`,
    stepBack: `<svg viewBox="0 0 32 32" fill="none" aria-hidden="true"><rect x="6" y="7" width="4" height="18" rx="2" fill="currentColor"/><polygon points="26,7 12,16 26,25" fill="currentColor"/></svg>`,
    stepFwd: `<svg viewBox="0 0 32 32" fill="none" aria-hidden="true"><rect x="22" y="7" width="4" height="18" rx="2" fill="currentColor"/><polygon points="6,7 20,16 6,25" fill="currentColor"/></svg>`,
    record: `<svg viewBox="0 0 32 32" fill="none" aria-hidden="true"><circle cx="16" cy="16" r="10" fill="currentColor"/></svg>`,
    stop: `<svg viewBox="0 0 32 32" fill="none" aria-hidden="true"><rect x="7" y="7" width="18" height="18" rx="4" fill="currentColor"/></svg>`,
    upload: `<svg viewBox="0 0 32 32" fill="none" aria-hidden="true"><path d="M16 21V6M10 12L16 6L22 12" stroke="currentColor" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round"/><path d="M6 21V24A2 2 0 0 0 8 26H24A2 2 0 0 0 26 24V21" stroke="currentColor" stroke-width="3.4" stroke-linecap="round"/></svg>`,
    trash: `<svg viewBox="0 0 32 32" fill="none" aria-hidden="true"><path d="M6 9H26M12 9V6H20V9M9 9L10.5 26H21.5L23 9" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></svg>`,
    check: `<svg viewBox="0 0 32 32" fill="none" aria-hidden="true"><path d="M6 17L13 24L26 9" stroke="currentColor" stroke-width="4.2" stroke-linecap="round" stroke-linejoin="round"/></svg>`,
    lines: `<svg viewBox="0 0 32 32" fill="none" aria-hidden="true"><line x1="4" y1="24" x2="28" y2="24" stroke="#FFC928" stroke-width="3.5" stroke-linecap="round"/><line x1="10" y1="6" x2="7" y2="27" stroke="currentColor" stroke-width="3" stroke-dasharray="4 3" stroke-linecap="round"/><line x1="22" y1="6" x2="25" y2="27" stroke="currentColor" stroke-width="3" stroke-dasharray="4 3" stroke-linecap="round"/></svg>`,
    rotate: `<svg viewBox="0 0 32 32" fill="none" aria-hidden="true"><rect x="4" y="10" width="24" height="14" rx="3" stroke="currentColor" stroke-width="3"/><path d="M18 5L23 5L23 10" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></svg>`,
    reset: `<svg viewBox="0 0 32 32" fill="none" aria-hidden="true"><path d="M25 16A9 9 0 1 1 22 9.5" stroke="currentColor" stroke-width="3.2" stroke-linecap="round"/><polygon points="26,5 26,13 18,13" fill="currentColor"/></svg>`,
    zoomIn: `<svg viewBox="0 0 32 32" fill="none" aria-hidden="true"><circle cx="14" cy="14" r="8" stroke="currentColor" stroke-width="3"/><line x1="20" y1="20" x2="27" y2="27" stroke="currentColor" stroke-width="3.4" stroke-linecap="round"/><line x1="14" y1="10" x2="14" y2="18" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"/><line x1="10" y1="14" x2="18" y2="14" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"/></svg>`,
    zoomOut: `<svg viewBox="0 0 32 32" fill="none" aria-hidden="true"><circle cx="14" cy="14" r="8" stroke="currentColor" stroke-width="3"/><line x1="20" y1="20" x2="27" y2="27" stroke="currentColor" stroke-width="3.4" stroke-linecap="round"/><line x1="10" y1="14" x2="18" y2="14" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"/></svg>`,
    flag: `<svg viewBox="0 0 32 32" fill="none" aria-hidden="true"><line x1="8" y1="5" x2="8" y2="27" stroke="currentColor" stroke-width="3.4" stroke-linecap="round"/><path d="M8 6H24L20 12L24 18H8V6Z" fill="currentColor"/></svg>`,
    soundOn: `<svg viewBox="0 0 32 32" fill="none" aria-hidden="true"><path d="M6 12H11L18 6V26L11 20H6V12Z" fill="currentColor"/><path d="M22 11A6 6 0 0 1 22 21M25 8A11 11 0 0 1 25 24" stroke="currentColor" stroke-width="3" stroke-linecap="round"/></svg>`,
    soundOff: `<svg viewBox="0 0 32 32" fill="none" aria-hidden="true"><path d="M6 12H11L18 6V26L11 20H6V12Z" fill="currentColor"/><path d="M22 12L28 20M28 12L22 20" stroke="currentColor" stroke-width="3.2" stroke-linecap="round"/></svg>`,
    list: `<svg viewBox="0 0 32 32" fill="none" aria-hidden="true"><line x1="9" y1="9" x2="26" y2="9" stroke="currentColor" stroke-width="3.2" stroke-linecap="round"/><line x1="9" y1="16" x2="26" y2="16" stroke="currentColor" stroke-width="3.2" stroke-linecap="round"/><line x1="9" y1="23" x2="26" y2="23" stroke="currentColor" stroke-width="3.2" stroke-linecap="round"/><circle cx="5" cy="9" r="2" fill="#FFC928"/><circle cx="5" cy="16" r="2" fill="#FFC928"/><circle cx="5" cy="23" r="2" fill="#FFC928"/></svg>`,
    logo: `<svg viewBox="0 0 128 128" fill="none" aria-hidden="true">
      <rect width="128" height="128" rx="28" fill="#0B3D2E" stroke="#277E63" stroke-width="4"/>
      <circle cx="64" cy="66" r="46" fill="#135541"/>
      <polygon points="10,76 44,68 42,84 12,88" fill="#FFC928"/>
      <rect x="20" y="100" width="88" height="6" rx="3" fill="#E8F5E9"/>
      <rect x="48" y="42" width="8" height="60" rx="4" transform="rotate(-6 52 100)" fill="#FFC928"/>
      <rect x="64" y="40" width="8" height="62" rx="4" transform="rotate(14 68 100)" fill="#FFD859"/>
      <rect x="80" y="44" width="8" height="58" rx="4" transform="rotate(26 84 100)" fill="#FFC928"/>
      <rect x="44" y="22" width="20" height="6" rx="3" transform="rotate(-34 54 25)" fill="#FF8A34"/>
      <rect x="76" y="18" width="20" height="6" rx="3" transform="rotate(34 86 21)" fill="#FF8A34"/>
      <circle cx="48" cy="74" r="15" fill="#FF4D4D" stroke="#0B3D2E" stroke-width="3"/>
      <path d="M37 66Q48 74 59 82" stroke="#FFFFFF" stroke-width="2.5" stroke-dasharray="3 3" stroke-linecap="round"/>
    </svg>`
  };

  function splashSVG() {
    return `<svg viewBox="0 0 320 200" fill="none" class="splash-stage" aria-label="Cricket ball hitting stumps">
      <!-- Ground -->
      <rect x="18" y="168" width="284" height="10" rx="5" fill="#E8F5E9"/>
      <rect x="34" y="178" width="252" height="5" rx="2.5" fill="#17624B"/>
      <!-- Stumps -->
      <g class="sp-stump-l">
        <rect x="202" y="70" width="13" height="102" rx="6.5" fill="#FFC928" stroke="#072A20" stroke-width="3"/>
      </g>
      <g class="sp-stump-m">
        <rect x="224" y="66" width="13" height="106" rx="6.5" fill="#FFD95E" stroke="#072A20" stroke-width="3"/>
      </g>
      <g class="sp-stump-r">
        <rect x="246" y="70" width="13" height="102" rx="6.5" fill="#FFC928" stroke="#072A20" stroke-width="3"/>
      </g>
      <!-- Bails -->
      <g class="sp-bail-l">
        <rect x="202" y="60" width="27" height="9" rx="4.5" fill="#FF8A34" stroke="#072A20" stroke-width="2.5"/>
      </g>
      <g class="sp-bail-r">
        <rect x="232" y="60" width="27" height="9" rx="4.5" fill="#FF8A34" stroke="#072A20" stroke-width="2.5"/>
      </g>
      <!-- Impact burst -->
      <g class="sp-burst" fill="#FFFFFF">
        <polygon points="200,112 180,82 210,98"/>
        <polygon points="214,96 226,64 232,100"/>
        <polygon points="236,104 274,82 246,118"/>
        <polygon points="196,138 176,158 206,152"/>
      </g>
      <!-- Ball rolling in -->
      <g class="sp-ball-group">
        <g class="sp-ball-spin">
          <circle cx="196" cy="140" r="24" fill="#FF4D4D" stroke="#072A20" stroke-width="4"/>
          <path d="M179 128Q196 140 213 152" stroke="#FFFFFF" stroke-width="4" stroke-linecap="round" stroke-dasharray="5 5"/>
          <circle cx="187" cy="130" r="4" fill="#FF9C9C"/>
        </g>
      </g>
    </svg>`;
  }

  function umpireFigure(type) {
    // Shared base: friendly flat-design umpire (white hat, yellow/white shirt, dark trousers)
    const headAndBody = `
      <ellipse cx="100" cy="198" rx="44" ry="8" fill="rgba(0,0,0,0.22)"/>
      <rect x="78" y="138" width="18" height="58" rx="7" fill="#0B2219"/>
      <rect x="104" y="138" width="18" height="58" rx="7" fill="#0B2219"/>
      <rect x="72" y="82" width="56" height="62" rx="14" fill="#FFFFFF"/>
      <rect x="72" y="114" width="56" height="10" fill="#0B3D2E" opacity="0.22"/>
      <circle cx="100" cy="58" r="21" fill="#F6C39B"/>
      <ellipse cx="100" cy="40" rx="28" ry="6" fill="#FFFFFF"/>
      <path d="M80 40C80 26 120 26 120 40Z" fill="#FFFFFF"/>
      <rect x="82" y="37" width="36" height="4" rx="2" fill="#0B3D2E"/>
      <circle cx="93" cy="58" r="2.6" fill="#0B2219"/>
      <circle cx="107" cy="58" r="2.6" fill="#0B2219"/>
      <path d="M93 67Q100 72 107 67" stroke="#0B2219" stroke-width="2.6" stroke-linecap="round"/>
    `;

    if (type === "OUT") {
      return `<svg viewBox="0 0 200 212" class="decision-figure" fill="none" aria-label="Umpire signaling OUT">
        <!-- Left arm resting -->
        <rect x="52" y="88" width="22" height="50" rx="11" transform="rotate(14 63 94)" fill="#FFFFFF"/>
        <circle cx="52" cy="138" r="9" fill="#F6C39B"/>
        <!-- Right arm raised with finger UP -->
        <g class="ump-arm-out">
          <rect x="122" y="28" width="22" height="66" rx="11" transform="rotate(12 133 88)" fill="#FFFFFF"/>
          <circle cx="144" cy="30" r="10" fill="#F6C39B"/>
          <rect x="140" y="6" width="9" height="26" rx="4.5" fill="#F6C39B"/>
        </g>
        ${headAndBody}
      </svg>`;
    }

    if (type === "WIDE") {
      return `<svg viewBox="0 0 200 212" class="decision-figure" fill="none" aria-label="Umpire signaling WIDE">
        <g class="ump-arm-wide-l">
          <rect x="12" y="86" width="64" height="21" rx="10.5" fill="#FFFFFF"/>
          <circle cx="14" cy="96.5" r="10" fill="#F6C39B"/>
        </g>
        <g class="ump-arm-wide-r">
          <rect x="124" y="86" width="64" height="21" rx="10.5" fill="#FFFFFF"/>
          <circle cx="186" cy="96.5" r="10" fill="#F6C39B"/>
        </g>
        ${headAndBody}
      </svg>`;
    }

    if (type === "NO_BALL") {
      return `<svg viewBox="0 0 200 212" class="decision-figure" fill="none" aria-label="Umpire signaling NO BALL">
        <rect x="52" y="88" width="21" height="50" rx="10.5" transform="rotate(12 62 94)" fill="#FFFFFF"/>
        <circle cx="53" cy="138" r="9" fill="#F6C39B"/>
        <g class="ump-arm-nb">
          <rect x="124" y="85" width="66" height="22" rx="11" fill="#FFFFFF"/>
          <circle cx="187" cy="96" r="10.5" fill="#F6C39B"/>
        </g>
        ${headAndBody}
      </svg>`;
    }

    // NOT OUT — safe / crossed horizontal forearms signal
    return `<svg viewBox="0 0 200 212" class="decision-figure" fill="none" aria-label="Umpire signaling NOT OUT">
      ${headAndBody}
      <g class="ump-arms-safe">
        <rect x="44" y="96" width="66" height="19" rx="9.5" transform="rotate(16 74 105)" fill="#FFFFFF" stroke="#0B3D2E" stroke-width="2"/>
        <rect x="90" y="96" width="66" height="19" rx="9.5" transform="rotate(-16 126 105)" fill="#FFFFFF" stroke="#0B3D2E" stroke-width="2"/>
        <circle cx="48" cy="98" r="9.5" fill="#F6C39B"/>
        <circle cx="152" cy="98" r="9.5" fill="#F6C39B"/>
      </g>
    </svg>`;
  }

  function hydrateIcons(root) {
    (root || document).querySelectorAll("[data-icon]").forEach((el) => {
      const name = el.getAttribute("data-icon");
      if (icons[name]) el.innerHTML = icons[name];
    });
  }

  return {
    get: (name) => icons[name] || "",
    splashSVG,
    umpireFigure,
    hydrateIcons
  };
})();
