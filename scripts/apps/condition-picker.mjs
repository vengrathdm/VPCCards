import { TEMPLATES } from "../constants.mjs";

const { ApplicationV2, HandlebarsApplicationMixin } = foundry.applications.api;

/**
 * Native Condition Picker dialog for the Effects tab "Add Condition" button (Requirement 10.5).
 * Uses exclusively D&D5e 6.1.2 status/condition APIs (`toggleStatusEffect` and `ActiveEffect.fromStatusEffect`).
 */
export class ConditionPickerDialog extends HandlebarsApplicationMixin(ApplicationV2) {
  /**
   * @param {object} options
   * @param {Actor} options.actor  Target Character Actor.
   */
  constructor(options = {}) {
    super(options);
    this.actor = options.actor;
    this._query = "";
  }

  /** @override */
  static DEFAULT_OPTIONS = {
    classes: ["dnd5e2", "vpc-atelier-app", "vpc-condition-picker"],
    tag: "div",
    position: {
      width: 480,
      height: 540
    },
    window: {
      icon: "fa-solid fa-bolt",
      title: "VPCCARDS.Effects.ConditionPickerTitle",
      resizable: true
    },
    actions: {
      toggleCondition: ConditionPickerDialog.#onToggleCondition,
      stepCondition: ConditionPickerDialog.#onStepCondition
    }
  };

  /** @override */
  static PARTS = {
    body: {
      template: TEMPLATES.conditionPicker,
      scrollable: [".vpc-condition-grid"]
    }
  };

  /** @override */
  async _prepareContext(options) {
    const context = await super._prepareContext(options);
    const conditions = [];

    for ( const [id, cfg] of Object.entries(CONFIG.DND5E.conditionTypes ?? {}) ) {
      if ( cfg.pseudo ) continue;
      const staticEffectId = dnd5e.utils.staticID(`dnd5e${id}`);
      const existing = this.actor.effects.get(staticEffectId);
      const hasLevels = Number.isInteger(cfg.levels) && (cfg.levels > 0);
      const currentLevel = hasLevels ? (this.actor.system.conditions?.[id] ?? 0) : 0;
      const active = hasLevels ? (currentLevel > 0) : Boolean(existing && !existing.disabled);

      conditions.push({
        id,
        name: cfg.name ?? id,
        img: existing?.img ?? cfg.img ?? "icons/svg/aura.svg",
        reference: cfg.reference ?? "",
        active,
        hasLevels,
        level: currentLevel,
        maxLevels: cfg.levels ?? 0,
        levelLabel: hasLevels
          ? game.i18n.format("VPCCARDS.Effects.ExhaustionLevel", { level: currentLevel, max: cfg.levels })
          : "",
        searchText: `${cfg.name ?? id} ${id}`.toLowerCase()
      });
    }

    conditions.sort((a, b) => a.name.localeCompare(b.name, game.i18n.lang));
    context.conditions = conditions;
    context.query = this._query;
    return context;
  }

  /** @override */
  _onRender(context, options) {
    super._onRender(context, options);
    const searchInput = this.element.querySelector(".vpc-picker-search");
    if ( searchInput ) {
      searchInput.addEventListener("input", event => {
        this._query = event.currentTarget.value ?? "";
        const q = this._query.trim().toLowerCase();
        for ( const card of this.element.querySelectorAll(".vpc-condition-row") ) {
          card.hidden = Boolean(q) && !(card.dataset.search ?? "").includes(q);
        }
      });
    }
  }

  /**
   * Toggle a standard on/off condition using native D&D5e status effect creation/removal.
   * @this {ConditionPickerDialog}
   * @param {PointerEvent} event
   * @param {HTMLElement} target
   */
  static async #onToggleCondition(event, target) {
    if ( !this.actor?.isOwner ) return;
    const conditionId = target.closest("[data-condition-id]")?.dataset.conditionId;
    if ( !conditionId ) return;

    const cfg = CONFIG.DND5E.conditionTypes?.[conditionId];
    if ( cfg?.levels ) {
      await this.actor.toggleStatusEffect(conditionId, { levels: 1 });
    } else {
      const staticEffectId = dnd5e.utils.staticID(`dnd5e${conditionId}`);
      const existing = this.actor.effects.get(staticEffectId);
      if ( existing ) await existing.delete();
      else {
        const effectData = await ActiveEffect.implementation.fromStatusEffect(conditionId);
        await ActiveEffect.implementation.create(effectData, { parent: this.actor, keepId: true });
      }
    }
    this.render();
  }

  /**
   * Increment or decrement a multi-level condition such as Exhaustion.
   * @this {ConditionPickerDialog}
   * @param {PointerEvent} event
   * @param {HTMLElement} target
   */
  static async #onStepCondition(event, target) {
    if ( !this.actor?.isOwner ) return;
    const conditionId = target.closest("[data-condition-id]")?.dataset.conditionId;
    const delta = Number(target.dataset.delta);
    if ( !conditionId || !delta ) return;
    await this.actor.toggleStatusEffect(conditionId, { levels: delta });
    this.render();
  }
}
