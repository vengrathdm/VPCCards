import {
  DEFAULT_OVERVIEW_PANELS,
  FONT_CHOICES,
  getDefaultCharacterConfig,
  LAYOUTS,
  MODULE_ID,
  resolveCharacterConfig,
  TEMPLATES,
  THEMES
} from "../constants.mjs";

const { ApplicationV2, HandlebarsApplicationMixin } = foundry.applications.api;

/**
 * Interactive Theme, Layout, Palette, Background, Typography, and Panel Studio
 * with real-time non-destructive live preview on the parent Character Atelier sheet.
 */
export class AtelierStudioDialog extends HandlebarsApplicationMixin(ApplicationV2) {
  /**
   * @param {object} options
   * @param {Actor} options.actor                 The Character Actor being customized.
   * @param {CharacterAtelierSheet} options.sheet The open CharacterAtelierSheet instance.
   */
  constructor(options = {}) {
    super(options);
    this.actor = options.actor;
    this.sheet = options.sheet ?? null;
    this._studioTab = "themes";
    this._savedCommitted = false;

    const resolved = resolveCharacterConfig(this.actor);
    const rawSaved = foundry.utils.deepClone(this.actor.getFlag(MODULE_ID, "config") ?? {});
    this._draft = foundry.utils.mergeObject(getDefaultCharacterConfig(), rawSaved, {
      inplace: false,
      insertKeys: true
    });
    this._draft.overviewPanels = resolved.overviewPanels.map(p => ({ ...p }));

    // Seed custom color pickers from effective theme when customColors was not previously enabled
    if ( !rawSaved?.customColors?.enabled && resolved.themeDef?.palette ) {
      Object.assign(this._draft.customColors, resolved.themeDef.palette, { enabled: false });
    }
  }

  /** @override */
  static DEFAULT_OPTIONS = {
    classes: ["dnd5e2", "vpc-atelier-app", "vpc-atelier-studio"],
    tag: "div",
    position: {
      width: 640,
      height: 660
    },
    window: {
      icon: "fa-solid fa-palette",
      resizable: true
    },
    actions: {
      switchStudioTab: AtelierStudioDialog.#onSwitchStudioTab,
      selectTheme: AtelierStudioDialog.#onSelectTheme,
      selectLayout: AtelierStudioDialog.#onSelectLayout,
      selectDensity: AtelierStudioDialog.#onSelectDensity,
      movePanel: AtelierStudioDialog.#onMovePanel,
      browseBackground: AtelierStudioDialog.#onBrowseBackground,
      seedColorsFromTheme: AtelierStudioDialog.#onSeedColorsFromTheme,
      saveConfig: AtelierStudioDialog.#onSaveConfig,
      resetConfig: AtelierStudioDialog.#onResetConfig,
      cancelStudio: AtelierStudioDialog.#onCancelStudio
    }
  };

  /** @override */
  static PARTS = {
    body: {
      template: TEMPLATES.atelierStudio,
      scrollable: [".vpc-studio-content"]
    }
  };

  /** @override */
  get title() {
    return game.i18n.format("VPCCARDS.Studio.Title", { name: this.actor?.name ?? "" });
  }

  /** @override */
  async _prepareContext(options) {
    const context = await super._prepareContext(options);
    const resolved = resolveCharacterConfig(this.actor, this._draft);
    const worldThemeId = game.settings.get(MODULE_ID, "defaultTheme") || "gilded-grimoire";
    const worldLayoutId = game.settings.get(MODULE_ID, "defaultLayout") || "classic-atelier";

    context.studioTabs = [
      { id: "themes", label: "VPCCARDS.Studio.TabThemes", icon: "fa-solid fa-swatchbook", active: this._studioTab === "themes" },
      { id: "layouts", label: "VPCCARDS.Studio.TabLayouts", icon: "fa-solid fa-table-columns", active: this._studioTab === "layouts" },
      { id: "colors", label: "VPCCARDS.Studio.TabColors", icon: "fa-solid fa-droplet", active: this._studioTab === "colors" },
      { id: "typography", label: "VPCCARDS.Studio.TabTypography", icon: "fa-solid fa-font", active: this._studioTab === "typography" }
    ];
    context.activeTab = this._studioTab;
    context.draft = this._draft;
    context.usingWorldTheme = !this._draft.theme;
    context.usingWorldLayout = !this._draft.layout;
    context.worldThemeLabel = game.i18n.localize(THEMES[worldThemeId]?.label ?? worldThemeId);
    context.worldLayoutLabel = game.i18n.localize(LAYOUTS[worldLayoutId]?.label ?? worldLayoutId);

    context.themes = Object.values(THEMES).map(t => ({
      ...t,
      selected: resolved.effectiveTheme === t.id,
      explicit: this._draft.theme === t.id
    }));

    context.layouts = Object.values(LAYOUTS).map(l => ({
      ...l,
      selected: resolved.effectiveLayout === l.id,
      explicit: this._draft.layout === l.id
    }));

    context.densities = [
      { id: "compact", label: "VPCCARDS.Studio.DensityCompact", icon: "fa-solid fa-compress", active: this._draft.density === "compact" },
      { id: "normal", label: "VPCCARDS.Studio.DensityNormal", icon: "fa-solid fa-grip-lines", active: this._draft.density === "normal" },
      { id: "expanded", label: "VPCCARDS.Studio.DensityExpanded", icon: "fa-solid fa-expand", active: this._draft.density === "expanded" }
    ];

    context.panels = this._draft.overviewPanels.map((p, idx, arr) => ({
      ...p,
      index: idx,
      label: `VPCCARDS.Panels.${p.id}`,
      isFirst: idx === 0,
      isLast: idx === (arr.length - 1),
      isWide: p.span === "wide"
    }));

    context.headingFonts = Object.entries(FONT_CHOICES.heading).map(([id, f]) => ({
      id,
      label: f.label,
      selected: this._draft.typography.headingFont === id
    }));

    context.bodyFonts = Object.entries(FONT_CHOICES.body).map(([id, f]) => ({
      id,
      label: f.label,
      selected: this._draft.typography.bodyFont === id
    }));

    context.weights = [
      { id: "normal", label: "400 — Regular", selected: this._draft.typography.weight === "normal" },
      { id: "500", label: "500 — Medium", selected: this._draft.typography.weight === "500" },
      { id: "600", label: "600 — Semi-Bold", selected: this._draft.typography.weight === "600" }
    ];

    context.opacityPercent = Math.round((this._draft.customBackground.opacity ?? 0.35) * 100);

    return context;
  }

  /** @override */
  _onRender(context, options) {
    super._onRender(context, options);
    this.#pushLivePreview();

    for ( const input of this.element.querySelectorAll("[data-draft-path]") ) {
      const eventName = (input.type === "range" || input.type === "color") ? "input" : "change";
      input.addEventListener(eventName, event => {
        const el = event.currentTarget;
        const path = el.dataset.draftPath;
        let val;
        if ( el.type === "checkbox" ) val = el.checked;
        else if ( el.dataset.dtype === "Number" || el.type === "range" ) val = Number(el.value);
        else val = el.value;

        if ( path === "customBackground.opacity" ) {
          val = Math.clamp(Number(el.value) / 100, 0, 1);
          const readout = this.element.querySelector(".vpc-opacity-readout");
          if ( readout ) readout.textContent = `${Math.round(val * 100)}%`;
        }
        if ( path === "typography.scale" ) {
          const readout = this.element.querySelector(".vpc-scale-readout");
          if ( readout ) readout.textContent = `${val}%`;
        }

        foundry.utils.setProperty(this._draft, path, val);
        this.#pushLivePreview(path.startsWith("overviewPanels") || path.startsWith("sidebarExtras"));
      });
    }

    for ( const panelToggle of this.element.querySelectorAll("[data-panel-prop]") ) {
      panelToggle.addEventListener("change", event => {
        const el = event.currentTarget;
        const idx = Number(el.closest("[data-panel-index]")?.dataset.panelIndex);
        const prop = el.dataset.panelProp;
        const entry = this._draft.overviewPanels[idx];
        if ( !entry ) return;
        if ( prop === "visible" ) entry.visible = el.checked;
        else if ( prop === "span" ) entry.span = el.value === "wide" ? "wide" : "normal";
        this.#pushLivePreview(true);
      });
    }
  }

  /**
   * Push transient preview configuration to the live CharacterAtelierSheet.
   * @param {boolean} [fullRender=false]  Whether panel structure changed requiring part re-render.
   */
  #pushLivePreview(fullRender = false) {
    if ( !this.sheet?.rendered ) return;
    this.sheet.setPreviewConfig(foundry.utils.deepClone(this._draft), { fullRender });
  }

  /** @override */
  async _onClose(options) {
    if ( !this._savedCommitted && this.sheet?.rendered ) {
      this.sheet.setPreviewConfig(null, { fullRender: true });
    }
    return super._onClose(options);
  }

  /** @this {AtelierStudioDialog} */
  static #onSwitchStudioTab(event, target) {
    this._studioTab = target.dataset.tab || "themes";
    this.render();
  }

  /** @this {AtelierStudioDialog} */
  static #onSelectTheme(event, target) {
    const themeId = target.dataset.theme ?? "";
    this._draft.theme = themeId;
    if ( !this._draft.customColors.enabled ) {
      const resolved = resolveCharacterConfig(this.actor, this._draft);
      if ( resolved.themeDef?.palette ) {
        Object.assign(this._draft.customColors, resolved.themeDef.palette, { enabled: false });
      }
    }
    this.#pushLivePreview(false);
    this.render();
  }

  /** @this {AtelierStudioDialog} */
  static #onSelectLayout(event, target) {
    this._draft.layout = target.dataset.layout ?? "";
    this.#pushLivePreview(false);
    this.render();
  }

  /** @this {AtelierStudioDialog} */
  static #onSelectDensity(event, target) {
    this._draft.density = target.dataset.density || "normal";
    this.#pushLivePreview(false);
    this.render();
  }

  /** @this {AtelierStudioDialog} */
  static #onMovePanel(event, target) {
    const idx = Number(target.closest("[data-panel-index]")?.dataset.panelIndex);
    const dir = Number(target.dataset.dir);
    const swapIdx = idx + dir;
    if ( isNaN(idx) || (swapIdx < 0) || (swapIdx >= this._draft.overviewPanels.length) ) return;
    const arr = this._draft.overviewPanels;
    [arr[idx], arr[swapIdx]] = [arr[swapIdx], arr[idx]];
    this.#pushLivePreview(true);
    this.render();
  }

  /** @this {AtelierStudioDialog} */
  static async #onBrowseBackground(event, target) {
    const fp = new foundry.applications.apps.FilePicker.implementation({
      type: "imagevideo",
      current: this._draft.customBackground.src || "",
      callback: path => {
        this._draft.customBackground.src = path;
        this.#pushLivePreview(false);
        this.render();
      }
    });
    await fp.browse();
  }

  /** @this {AtelierStudioDialog} */
  static #onSeedColorsFromTheme() {
    const resolved = resolveCharacterConfig(this.actor, this._draft);
    if ( resolved.themeDef?.palette ) {
      Object.assign(this._draft.customColors, resolved.themeDef.palette);
      this.#pushLivePreview(false);
      this.render();
    }
  }

  /** @this {AtelierStudioDialog} */
  static async #onSaveConfig() {
    if ( !this.actor?.isOwner ) return;
    this._savedCommitted = true;
    if ( this.sheet ) this.sheet.setPreviewConfig(null, { fullRender: false });
    await this.actor.setFlag(MODULE_ID, "config", foundry.utils.deepClone(this._draft));
    if ( this.sheet?.rendered ) this.sheet.render();
    await this.close();
  }

  /** @this {AtelierStudioDialog} */
  static async #onResetConfig() {
    if ( !this.actor?.isOwner ) return;
    const defaults = getDefaultCharacterConfig();
    defaults.overviewPanels = foundry.utils.deepClone(DEFAULT_OVERVIEW_PANELS);
    this._draft = defaults;
    this._savedCommitted = true;
    if ( this.sheet ) this.sheet.setPreviewConfig(null, { fullRender: false });
    await this.actor.unsetFlag(MODULE_ID, "config");
    if ( this.sheet?.rendered ) this.sheet.render();
    await this.close();
  }

  /** @this {AtelierStudioDialog} */
  static async #onCancelStudio() {
    this._savedCommitted = false;
    await this.close();
  }
}
