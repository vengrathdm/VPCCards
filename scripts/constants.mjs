/**
 * Core constants, theme definitions, layout presets, and configuration helpers
 * for VPC Cards — Character Atelier (Foundry VTT V14 + D&D5e 6.1.2).
 */

export const MODULE_ID = "vpccards";
export const MODULE_PATH = `modules/${MODULE_ID}`;

export const OVERVIEW_SLOT_COUNT = 5;

/**
 * Five dedicated Overview quick-skill keys (Requirement 5.4).
 * Actual labels, modifiers, abilities, and proficiency states are resolved dynamically from Actor data.
 * @type {string[]}
 */
export const QUICK_SKILL_KEYS = ["prc", "inv", "ins", "ste", "ath"];

/**
 * Module Handlebars template paths.
 */
export const TEMPLATES = {
  header: `${MODULE_PATH}/templates/parts/atelier-header.hbs`,
  overview: `${MODULE_PATH}/templates/tabs/overview.hbs`,
  specialTraits: `${MODULE_PATH}/templates/tabs/special-traits.hbs`,
  theme2Ornaments: `${MODULE_PATH}/templates/theme2/ornaments.hbs`,
  theme2Tabs: `${MODULE_PATH}/templates/theme2/tabs.hbs`,
  theme2Header: `${MODULE_PATH}/templates/theme2/header.hbs`,
  theme2Sidebar: `${MODULE_PATH}/templates/theme2/sidebar.hbs`,
  theme2Overview: `${MODULE_PATH}/templates/theme2/overview.hbs`,
  theme2Tray: `${MODULE_PATH}/templates/theme2/tray.hbs`,
  favoritePicker: `${MODULE_PATH}/templates/apps/favorite-picker.hbs`,
  conditionPicker: `${MODULE_PATH}/templates/apps/condition-picker.hbs`,
  atelierStudio: `${MODULE_PATH}/templates/apps/atelier-studio.hbs`
};

/**
 * Fallback inline SVG data URI used when an Actor has no configured artwork or image loading fails.
 */
export const FALLBACK_PORTRAIT_SVG = `data:image/svg+xml;utf8,${encodeURIComponent(
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 240 320">
    <defs>
      <linearGradient id="bg" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stop-color="#221c18"/>
        <stop offset="100%" stop-color="#110e0c"/>
      </linearGradient>
      <linearGradient id="gold" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="#e5c77b"/>
        <stop offset="100%" stop-color="#9f7932"/>
      </linearGradient>
    </defs>
    <rect width="240" height="320" fill="url(#bg)"/>
    <rect x="12" y="12" width="216" height="296" rx="10" fill="none" stroke="url(#gold)" stroke-width="2" opacity="0.65"/>
    <circle cx="120" cy="118" r="44" fill="none" stroke="url(#gold)" stroke-width="2.5" opacity="0.8"/>
    <circle cx="120" cy="112" r="22" fill="url(#gold)" opacity="0.35"/>
    <path d="M68 236 C68 186, 172 186, 172 236 Z" fill="url(#gold)" opacity="0.28"/>
    <path d="M120 44 L126 60 L142 66 L126 72 L120 88 L114 72 L98 66 L114 60 Z" fill="url(#gold)" opacity="0.7"/>
  </svg>`
)}`;

/**
 * Independent visual theme families (Requirement 14).
 * Separated completely from layouts so any theme pairs with any layout or density mode.
 */
export const THEMES = {
  "gilded-grimoire": {
    id: "gilded-grimoire",
    label: "VPCCARDS.Themes.gilded-grimoire.Name",
    tagline: "VPCCARDS.Themes.gilded-grimoire.Tagline",
    icon: "fa-solid fa-book-sparkles",
    colorScheme: "dark",
    palette: {
      accent: "#d6b05c",
      accentAlt: "#9e2a2b",
      surface: "#1f1916",
      background: "#14100e",
      border: "#b89040",
      text: "#f3ead8",
      textMuted: "#bfb099"
    }
  },
  "gothic-reliquary": {
    id: "gothic-reliquary",
    label: "VPCCARDS.Themes.gothic-reliquary.Name",
    tagline: "VPCCARDS.Themes.gothic-reliquary.Tagline",
    icon: "fa-solid fa-church",
    colorScheme: "dark",
    palette: {
      accent: "#c9cfd8",
      accentAlt: "#b81d33",
      surface: "#17171c",
      background: "#0d0d11",
      border: "#7f8794",
      text: "#eceef2",
      textMuted: "#9ea5b3"
    }
  },
  "astral-arcanum": {
    id: "astral-arcanum",
    label: "VPCCARDS.Themes.astral-arcanum.Name",
    tagline: "VPCCARDS.Themes.astral-arcanum.Tagline",
    icon: "fa-solid fa-moon-stars",
    colorScheme: "dark",
    palette: {
      accent: "#6ad4f5",
      accentAlt: "#d4af5f",
      surface: "#131b2e",
      background: "#0a1020",
      border: "#4895bd",
      text: "#e8f3fc",
      textMuted: "#9ab6cf"
    }
  },
  "sylvan-verdance": {
    id: "sylvan-verdance",
    label: "VPCCARDS.Themes.sylvan-verdance.Name",
    tagline: "VPCCARDS.Themes.sylvan-verdance.Tagline",
    icon: "fa-solid fa-leaf",
    colorScheme: "dark",
    palette: {
      accent: "#86c97a",
      accentAlt: "#d4a353",
      surface: "#162119",
      background: "#0d1510",
      border: "#5d9654",
      text: "#e9f2e6",
      textMuted: "#a4baa0"
    }
  },
  "infernal-brass": {
    id: "infernal-brass",
    label: "VPCCARDS.Themes.infernal-brass.Name",
    tagline: "VPCCARDS.Themes.infernal-brass.Tagline",
    icon: "fa-solid fa-fire-flame-curved",
    colorScheme: "dark",
    palette: {
      accent: "#e8833a",
      accentAlt: "#c93524",
      surface: "#221512",
      background: "#130b09",
      border: "#b86128",
      text: "#f7e6dc",
      textMuted: "#c29d8c"
    }
  },
  "ivory-minimalist": {
    id: "ivory-minimalist",
    label: "VPCCARDS.Themes.ivory-minimalist.Name",
    tagline: "VPCCARDS.Themes.ivory-minimalist.Tagline",
    icon: "fa-solid fa-feather-pointed",
    colorScheme: "light",
    palette: {
      accent: "#8c6227",
      accentAlt: "#7c2529",
      surface: "#f7f2e7",
      background: "#ebe3d3",
      border: "#b59b72",
      text: "#231d16",
      textMuted: "#635646"
    }
  },
  "card-theme-2": {
    id: "card-theme-2",
    label: "VPCCARDS.Themes.card-theme-2.Name",
    tagline: "VPCCARDS.Themes.card-theme-2.Tagline",
    icon: "fa-solid fa-mask",
    colorScheme: "light",
    palette: {
      accent: "#b4445b",
      accentAlt: "#4d7873",
      surface: "#f4f0e6",
      background: "#efeadf",
      border: "#cfc6b3",
      text: "#211e27",
      textMuted: "#625d6f"
    }
  }
};

/**
 * Independent layout presets (Requirement 14).
 */
export const LAYOUTS = {
  "classic-atelier": {
    id: "classic-atelier",
    label: "VPCCARDS.Layouts.classic-atelier.Name",
    description: "VPCCARDS.Layouts.classic-atelier.Description",
    icon: "fa-solid fa-table-columns"
  },
  "cameo-parlour": {
    id: "cameo-parlour",
    label: "VPCCARDS.Layouts.cameo-parlour.Name",
    description: "VPCCARDS.Layouts.cameo-parlour.Description",
    icon: "fa-solid fa-portrait"
  },
  "tactical-command": {
    id: "tactical-command",
    label: "VPCCARDS.Layouts.tactical-command.Name",
    description: "VPCCARDS.Layouts.tactical-command.Description",
    icon: "fa-solid fa-shield-halved"
  },
  "portrait-showcase": {
    id: "portrait-showcase",
    label: "VPCCARDS.Layouts.portrait-showcase.Name",
    description: "VPCCARDS.Layouts.portrait-showcase.Description",
    icon: "fa-solid fa-id-badge"
  },
  "wide-chronicle": {
    id: "wide-chronicle",
    label: "VPCCARDS.Layouts.wide-chronicle.Name",
    description: "VPCCARDS.Layouts.wide-chronicle.Description",
    icon: "fa-solid fa-panorama"
  }
};

/**
 * Overview portrait frame styles (Requirement 5.1).
 */
export const PORTRAIT_FRAMES = {
  "cameo-oval": "VPCCARDS.Frames.cameo-oval",
  "gilded-arch": "VPCCARDS.Frames.gilded-arch",
  "tarot-card": "VPCCARDS.Frames.tarot-card",
  "arcane-astrolabe": "VPCCARDS.Frames.arcane-astrolabe",
  "gothic-crest": "VPCCARDS.Frames.gothic-crest",
  "sylvan-wreath": "VPCCARDS.Frames.sylvan-wreath",
  "obsidian-hex": "VPCCARDS.Frames.obsidian-hex",
  "minimal-bevel": "VPCCARDS.Frames.minimal-bevel",
  "frameless": "VPCCARDS.Frames.frameless"
};

/**
 * Typography choices utilizing D&D5e 6.1.2 & Foundry V14 bundled fonts + safe fallbacks.
 */
export const FONT_CHOICES = {
  heading: {
    "old-standard": { label: "Old Standard TT (CardTheme2 Cameo)", stack: '"Old Standard TT", "Book Antiqua", Georgia, serif' },
    modesto: { label: "Modesto Condensed (D&D Classic)", stack: '"Modesto Condensed", "Roboto Slab", Georgia, serif' },
    slab: { label: "Roboto Slab (Editorial)", stack: '"Roboto Slab", Georgia, serif' },
    cinzel: { label: "Cinzel / Trajan Serif", stack: '"Cinzel", "Palatino Linotype", "Book Antiqua", Georgia, serif' },
    condensed: { label: "Roboto Condensed (Modern)", stack: '"Roboto Condensed", "Signika", sans-serif' },
    signika: { label: "Signika (Foundry Clean)", stack: '"Signika", "Roboto", sans-serif' }
  },
  body: {
    spectral: { label: "Spectral (CardTheme2 Editorial)", stack: '"Spectral", Georgia, serif' },
    roboto: { label: "Roboto (D&D Standard)", stack: '"Roboto", "Signika", sans-serif' },
    condensed: { label: "Roboto Condensed (Compact)", stack: '"Roboto Condensed", "Roboto", sans-serif' },
    slab: { label: "Roboto Slab (Storybook)", stack: '"Roboto Slab", Georgia, serif' },
    signika: { label: "Signika (High Contrast)", stack: '"Signika", system-ui, sans-serif' }
  }
};

/**
 * Default Overview panel order and visibility configuration.
 */
export const DEFAULT_OVERVIEW_PANELS = [
  { id: "portrait", visible: true, span: "normal" },
  { id: "vitality", visible: true, span: "normal" },
  { id: "combat", visible: true, span: "normal" },
  { id: "skills", visible: true, span: "normal" },
  { id: "favorites", visible: true, span: "wide" }
];

/**
 * Factory producing clean default presentation flags for a character.
 * Stored exclusively under `actor.flags.vpccards` so mechanical Actor data is never altered.
 * @returns {object}
 */
export function getDefaultCharacterConfig() {
  return {
    theme: "",
    layout: "",
    density: "normal",
    customColors: {
      enabled: false,
      accent: "#d6b05c",
      accentAlt: "#9e2a2b",
      surface: "#1f1916",
      background: "#14100e",
      border: "#b89040",
      text: "#f3ead8",
      textMuted: "#bfb099"
    },
    customBackground: {
      src: "",
      opacity: 0.35
    },
    typography: {
      headingFont: "modesto",
      bodyFont: "roboto",
      scale: 100,
      weight: "normal"
    },
    overviewPanels: foundry.utils.deepClone(DEFAULT_OVERVIEW_PANELS),
    sidebarExtras: {
      showPassives: true,
      showConditions: true
    },
    overviewPortrait: {
      mode: "preferred",
      customSrc: "",
      frame: "gilded-arch",
      fit: "cover",
      scale: 1,
      offsetX: 0,
      offsetY: 0
    }
  };
}

/**
 * Resolve the effective presentation configuration for an Actor, merging defaults,
 * world settings, saved per-character flags, and optional transient studio preview data.
 * @param {Actor} actor
 * @param {object|null} [previewOverride=null]
 * @returns {object}
 */
export function resolveCharacterConfig(actor, previewOverride = null) {
  const defaults = getDefaultCharacterConfig();
  const saved = actor?.getFlag(MODULE_ID, "config") ?? {};
  const merged = foundry.utils.mergeObject(defaults, saved, { inplace: false, insertKeys: true });
  if ( previewOverride ) {
    foundry.utils.mergeObject(merged, previewOverride, { inplace: true, insertKeys: true });
  }

  let worldTheme = "gilded-grimoire";
  let worldLayout = "classic-atelier";
  try {
    worldTheme = game.settings.get(MODULE_ID, "defaultTheme") || worldTheme;
    worldLayout = game.settings.get(MODULE_ID, "defaultLayout") || worldLayout;
  } catch {
    // Fallback before settings init
  }

  merged.effectiveTheme = (merged.theme && THEMES[merged.theme]) ? merged.theme : (THEMES[worldTheme] ? worldTheme : "gilded-grimoire");
  merged.effectiveLayout = (merged.layout && LAYOUTS[merged.layout]) ? merged.layout : (LAYOUTS[worldLayout] ? worldLayout : "classic-atelier");
  merged.themeDef = THEMES[merged.effectiveTheme];
  merged.layoutDef = LAYOUTS[merged.effectiveLayout];

  // Ensure all known overview panels exist even if saved config came from an earlier state
  const seen = new Set();
  const normalizedPanels = [];
  for ( const p of Array.isArray(merged.overviewPanels) ? merged.overviewPanels : [] ) {
    if ( p?.id && DEFAULT_OVERVIEW_PANELS.some(d => d.id === p.id) && !seen.has(p.id) ) {
      seen.add(p.id);
      normalizedPanels.push({
        id: p.id,
        visible: p.visible !== false,
        span: p.span === "wide" ? "wide" : "normal"
      });
    }
  }
  for ( const def of DEFAULT_OVERVIEW_PANELS ) {
    if ( !seen.has(def.id) ) normalizedPanels.push({ ...def });
  }
  merged.overviewPanels = normalizedPanels;

  return merged;
}
