/**
 * Kohartist Live Brand Sync Engine
 * Usage:
 *   1. Include this script in the <head> or <body> of any page:
 *      <script src="https://kohartist.com/tools/kohartist-logo-sync.js" type="module"></script>
 * 
 *   2. Use the Custom Web Component anywhere in your HTML:
 *      <kohartist-logo variant="header"></kohartist-logo>
 *      <kohartist-logo variant="qr-center"></kohartist-logo>
 *      <kohartist-logo variant="stage"></kohartist-logo>
 *      <kohartist-logo variant="fan-portal"></kohartist-logo>
 * 
 *   3. Or programmatically subscribe to logo updates:
 *      window.KohartistBrand.onUpdate((brandData) => { ... });
 */

import { initializeApp } from "https://www.gstatic.com/firebasejs/11.6.1/firebase-app.js";
import { getFirestore, doc, onSnapshot } from "https://www.gstatic.com/firebasejs/11.6.1/firebase-firestore.js";

// Default Fallback Logo SVG (Original Kohartist Crescent & Heart)
const DEFAULT_BRAND_STATE = {
  prefix: "k",
  suffix: "hartist",
  fontFamily: "Space Grotesk",
  layout: "horizontal",
  pulseSpeed: "slow",
  colorHeart: "#f05a28",
  colorRing: "#e2e8f0",
  colorInnerBg: "#080a0f",
  colorGlow: "#f05a28",
  colorText: "#ffffff",
  letterSpacing: 2
};

// Global Store for Cached Active Brand Data
let activeBrandState = { ...DEFAULT_BRAND_STATE };
const listeners = new Set();

/**
 * Generates responsive vector SVG string based on current brand state.
 * @param {Object} state - The brand configuration object.
 * @param {String} variant - Surface layout preset ('header', 'qr-center', 'stage', 'fan-portal', 'custom')
 */
function renderVectorSVG(state = activeBrandState, variant = "header") {
  const isIconOnly = variant === "qr-center" || state.layout === "icon";
  const isVertical = state.layout === "vertical" && !isIconOnly;
  
  const pulseClass = state.pulseSpeed === 'slow' ? 'anim-pulse-slow' : state.pulseSpeed === 'fast' ? 'anim-pulse-fast' : '';

  const emblemCore = `
    <svg viewBox="0 0 100 100" class="w-full h-full overflow-visible">
      <defs>
        <filter id="sync-glow-filter" x="-30%" y="-30%" width="160%" height="160%">
          <feGaussianBlur stdDeviation="5" result="blur"/>
          <feComposite in="SourceGraphic" in2="blur" operator="over"/>
        </filter>
        <style>
          @keyframes syncPulseSlow {
            0%, 100% { transform: scale(1); opacity: 0.95; }
            50% { transform: scale(1.12); opacity: 1; }
          }
          @keyframes syncPulseFast {
            0%, 100% { transform: scale(0.98); opacity: 0.9; }
            30% { transform: scale(1.18); opacity: 1; }
            45% { transform: scale(1.04); }
            60% { transform: scale(1.14); }
          }
          .anim-pulse-slow { animation: syncPulseSlow 2.5s ease-in-out infinite; transform-origin: 50px 31px; }
          .anim-pulse-fast { animation: syncPulseFast 0.8s cubic-bezier(0.4, 0, 0.6, 1) infinite; transform-origin: 50px 31px; }
        </style>
      </defs>

      <!-- Backlight Halo Glow -->
      <circle cx="50" cy="50" r="40" fill="${state.colorGlow || '#f05a28'}" opacity="0.2" />

      <!-- Outer Light Crescent Arch -->
      <circle cx="50" cy="50" r="46" fill="${state.colorRing || '#e2e8f0'}" />
      
      <!-- Inner Off-Center Cutout Circle -->
      <circle cx="50" cy="58" r="36" fill="${state.colorInnerBg || '#080a0f'}" />
      
      <!-- Signature Koha Heart Emblem -->
      <g class="${pulseClass}">
        <path d="M 50 48 
                 C 45 42, 29 32, 29 22 
                 C 29 14, 37 10, 44 13 
                 C 47.5 14.5, 49 17.5, 50 19 
                 C 51 17.5, 52.5 14.5, 56 13 
                 C 63 10, 71 14, 71 22 
                 C 71 32, 55 42, 50 48 Z" 
              fill="${state.colorHeart || '#f05a28'}" />
      </g>
    </svg>
  `;

  if (isIconOnly) {
    return `
      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120" class="w-full h-full">
        <g transform="translate(10, 10)">
          ${emblemCore}
        </g>
      </svg>
    `;
  }

  if (isVertical) {
    return `
      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 300 220" class="w-full h-full max-w-xs">
        <g transform="translate(100, 10)" class="w-24 h-24">
          <svg x="0" y="0" width="100" height="100" viewBox="0 0 100 100">
            ${emblemCore}
          </svg>
        </g>
        <text x="150" y="165" 
              font-family="${state.fontFamily || 'Space Grotesk'}, sans-serif" 
              font-size="34" 
              font-weight="800" 
              fill="${state.colorText || '#ffffff'}" 
              text-anchor="middle" 
              letter-spacing="${state.letterSpacing || 2}px">
          ${state.prefix || 'k'}${state.suffix || 'hartist'}
        </text>
      </svg>
    `;
  }

  // Standard Horizontal Layout (Default)
  return `
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 540 120" class="w-full h-full">
      <g transform="translate(10, 0)">
        <text x="105" y="80" 
              font-family="${state.fontFamily || 'Space Grotesk'}, sans-serif" 
              font-size="76" 
              font-weight="800" 
              fill="${state.colorText || '#ffffff'}" 
              text-anchor="end" 
              letter-spacing="${state.letterSpacing || 2}px">
          ${state.prefix || 'k'}
        </text>
        <g transform="translate(112, 5)">
          <svg x="0" y="0" width="96" height="96" viewBox="0 0 100 100">
            ${emblemCore}
          </svg>
        </g>
        <text x="215" y="80" 
              font-family="${state.fontFamily || 'Space Grotesk'}, sans-serif" 
              font-size="76" 
              font-weight="800" 
              fill="${state.colorText || '#ffffff'}" 
              text-anchor="start" 
              letter-spacing="${state.letterSpacing || 2}px">
          ${state.suffix || 'hartist'}
        </text>
      </g>
    </svg>
  `;
}

class KohartistLogoElement extends HTMLElement {
  constructor() {
    super();
    this.attachShadow({ mode: "open" });
  }

  connectedCallback() {
    this.render();
    this.unsubscribe = KohartistBrand.onUpdate(() => this.render());
  }

  disconnectedCallback() {
    if (this.unsubscribe) this.unsubscribe();
  }

  static get observedAttributes() {
    return ["variant", "size"];
  }

  attributeChangedCallback() {
    this.render();
  }

  render() {
    const variant = this.getAttribute("variant") || "header";
    const customHeight = this.getAttribute("height");

    // Auto-sizing preset surface rules
    let heightStyle = "height: 36px;";
    if (variant === "header") heightStyle = "height: 32px; max-width: 220px;";
    if (variant === "qr-center") heightStyle = "height: 40px; width: 40px;";
    if (variant === "stage") heightStyle = "height: 110px; max-width: 480px;";
    if (variant === "fan-portal") heightStyle = "height: 48px; max-width: 260px;";
    if (customHeight) heightStyle = `height: ${customHeight};`;

    this.shadowRoot.innerHTML = `
      <style>
        :host {
          display: inline-flex;
          align-items: center;
          justify-content: center;
          vertical-align: middle;
        }
        .logo-container {
          ${heightStyle}
          display: flex;
          align-items: center;
          justify-content: center;
          transition: all 0.3s ease;
        }
      </style>
      <div class="logo-container">
        ${renderVectorSVG(activeBrandState, variant)}
      </div>
    `;
  }
}

if (!customElements.get("kohartist-logo")) {
  customElements.define("kohartist-logo", KohartistLogoElement);
}

// Global API Object exposed on Window
window.KohartistBrand = {
  getState: () => ({ ...activeBrandState }),
  renderSVG: (variant) => renderVectorSVG(activeBrandState, variant),
  onUpdate: (callback) => {
    listeners.add(callback);
    callback(activeBrandState);
    return () => listeners.delete(callback);
  }
};

// Initialize Firebase Sync Listener to Firestore Document
function initFirebaseSync() {
  const appId = typeof __app_id !== 'undefined' ? __app_id : 'kohartist-logo-lab';
  
  if (typeof __firebase_config !== 'undefined') {
    try {
      const firebaseConfig = JSON.parse(__firebase_config);
      const app = initializeApp(firebaseConfig);
      const db = getFirestore(app);
      
      const docRef = doc(db, 'artifacts', appId, 'public', 'data', 'brandConfig', 'activeBrand');
      
      // Subscribe to real-time broadcasts from /tools
      onSnapshot(docRef, (docSnap) => {
        if (docSnap.exists()) {
          const remoteState = docSnap.data();
          activeBrandState = { ...activeBrandState, ...remoteState };
          listeners.forEach(fn => fn(activeBrandState));
        }
      }, (err) => {
        console.debug("Kohartist Live Sync read fallback:", err);
      });
    } catch (e) {
      console.debug("Kohartist Sync initialization skipped:", e);
    }
  }
}

// Initialize local database REST sync
function initLocalDatabaseSync() {
  fetch('/api/brand/active-logo')
    .then(res => {
      if (!res.ok) throw new Error();
      return res.json();
    })
    .then(data => {
      if (data && data.prefix) {
        activeBrandState = { ...activeBrandState, ...data };
        listeners.forEach(fn => fn(activeBrandState));
      }
    })
    .catch(err => {
      console.debug("Local database brand sync skipped, using defaults:", err);
    });
}

// Auto-run Firestore and Local Database sync on load
if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", () => {
    initFirebaseSync();
    initLocalDatabaseSync();
  });
} else {
  initFirebaseSync();
  initLocalDatabaseSync();
}
