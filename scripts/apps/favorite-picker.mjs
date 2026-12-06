import { MODULE_ID, OVERVIEW_SLOT_COUNT, TEMPLATES } from "../constants.mjs";

const { ApplicationV2, HandlebarsApplicationMixin } = foundry.applications.api;

/**
 * Interactive picker dialog for assigning an Actor-owned Item, Spell, Feature, Feat,
 * Species/Background Trait, or Activity to one of the 5 Overview Favorite Slots.
 * Stores stable relative UUIDs (`foundry.utils.buildRelativeUuid`) without duplicating items.
 */
export class FavoritePickerDialog extends HandlebarsApplicationMixin(ApplicationV2) {
  /**
   * @param {object} options
   * @param {Actor} options.actor          The owning Character Actor.
   * @param {number} options.slotIndex     Slot index (0..4).
   * @param {Function} [options.onSelect]  Optional callback invoked after assignment.
   */
  constructor(options = {}) {
    super(options);
    this.actor = options.actor;
    this.slotIndex = Math.clamp(Number(options.slotIndex) || 0, 0, OVERVIEW_SLOT_COUNT - 1);
    this.onSelect = options.onSelect ?? null;
    this._category = "all";
    this._query = "";
  }

  /** @override */
  static DEFAULT_OPTIONS = {
    classes: ["dnd5e2", "vpc-atelier-app", "vpc-favorite-picker"],
    tag: "div",
    position: {
      width: 540,
      height: 580
    },
    window: {
      icon: "fa-solid fa-sparkles",
      resizable: true
    },
    actions: {
      filterCategory: FavoritePickerDialog.#onFilterCategory,
      selectCandidate: FavoritePickerDialog.#onSelectCandidate
    }
  };

  /** @override */
  static PARTS = {
    body: {
      template: TEMPLATES.favoritePicker,
      scrollable: [".vpc-picker-list"]
    }
  };

  /** @override */
  get title() {
    return game.i18n.format("VPCCARDS.Picker.Title", { slot: this.slotIndex + 1 });
  }

  /** @override */
  async _prepareContext(options) {
    const context = await super._prepareContext(options);
    const candidates = this.#collectCandidates();
    const query = this._query.trim().toLowerCase();

    context.slotNumber = this.slotIndex + 1;
    context.query = this._query;
    context.categories = [
      { id: "all", label: "VPCCARDS.Picker.FilterAll", active: this._category === "all" },
      { id: "inventory", label: "VPCCARDS.Picker.FilterInventory", active: this._category === "inventory" },
      { id: "spells", label: "VPCCARDS.Picker.FilterSpells", active: this._category === "spells" },
      { id: "features", label: "VPCCARDS.Picker.FilterFeatures", active: this._category === "features" },
      { id: "activities", label: "VPCCARDS.Picker.FilterActivities", active: this._category === "activities" }
    ];

    context.candidates = candidates.filter(c => {
      if ( (this._category !== "all") && (c.category !== this._category) ) return false;
      if ( !query ) return true;
      return c.searchText.includes(query);
    });

    return context;
  }

  /**
   * Gather all valid Actor-owned Items and Activities without creating duplicates.
   * @returns {object[]}
   */
  #collectCandidates() {
    const results = [];
    if ( !this.actor?.items ) return results;

    const excludedItemTypes = new Set(["class", "subclass", "race", "background"]);
    const sortedItems = Array.from(this.actor.items)
      .filter(item => !this.actor.hiddenItems?.has(item.id))
      .sort((a, b) => a.name.localeCompare(b.name, game.i18n.lang));

    for ( const item of sortedItems ) {
      if ( excludedItemTypes.has(item.type) ) continue;
      if ( item.dependentOrigin?.active === false ) continue;

      const relativeUuid = foundry.utils.buildRelativeUuid(item, this.actor);
      const typeLabel = game.i18n.localize(CONFIG.Item.typeLabels[item.type] ?? item.type);
      let category = "features";
      if ( item.type === "spell" ) category = "spells";
      else if ( item.system?.isPhysical || ("inventorySection" in (item.system?.constructor ?? {})) ) {
        category = "inventory";
      }

      const subtitleParts = [typeLabel];
      if ( item.type === "spell" ) {
        const lvl = item.system.level;
        subtitleParts.push(CONFIG.DND5E.spellLevels?.[lvl] ?? "");
      } else if ( item.system?.type?.label ) {
        subtitleParts.push(item.system.type.label);
      }
      if ( item.labels?.activation ) subtitleParts.push(item.labels.activation);

      results.push({
        uuid: relativeUuid,
        docType: "item",
        category,
        name: item.name,
        img: item.img || "icons/svg/item-bag.svg",
        subtitle: subtitleParts.filter(Boolean).join(" • "),
        searchText: `${item.name} ${typeLabel} ${subtitleParts.join(" ")}`.toLowerCase()
      });

      // Also expose individual non-hidden Activities on the item
      for ( const activity of item.system?.activities?.values?.() ?? [] ) {
        if ( activity.isHidden ) continue;
        const actUuid = `${relativeUuid}.Activity.${activity.id}`;
        const actName = `${item.name}: ${activity.name || typeLabel}`;
        const actSubtitle = [
          game.i18n.localize("DOCUMENT.Activity") || "Activity",
          activity.labels?.activation
        ].filter(Boolean).join(" • ");
        results.push({
          uuid: actUuid,
          docType: "activity",
          category: "activities",
          name: actName,
          img: activity.img || item.img || "icons/svg/dice-target.svg",
          subtitle: actSubtitle,
          searchText: `${actName} ${actSubtitle}`.toLowerCase()
        });
      }
    }

    return results;
  }

  /** @override */
  _onRender(context, options) {
    super._onRender(context, options);
    const searchInput = this.element.querySelector(".vpc-picker-search");
    if ( searchInput ) {
      searchInput.addEventListener("input", event => {
        this._query = event.currentTarget.value ?? "";
        this.#filterDOM();
      });
      if ( options.isFirstRender ) searchInput.focus();
    }
  }

  /**
   * Fast client-side live search without losing input focus.
   */
  #filterDOM() {
    const query = this._query.trim().toLowerCase();
    let visibleCount = 0;
    for ( const row of this.element.querySelectorAll(".vpc-picker-item") ) {
      const catMatch = (this._category === "all") || (row.dataset.category === this._category);
      const textMatch = !query || (row.dataset.search ?? "").includes(query);
      const show = catMatch && textMatch;
      row.hidden = !show;
      if ( show ) visibleCount++;
    }
    const emptyEl = this.element.querySelector(".vpc-picker-empty");
    if ( emptyEl ) emptyEl.hidden = visibleCount > 0;
  }

  /**
   * Filter candidate list by category pill.
   * @this {FavoritePickerDialog}
   * @param {PointerEvent} event
   * @param {HTMLElement} target
   */
  static #onFilterCategory(event, target) {
    this._category = target.dataset.category || "all";
    for ( const btn of this.element.querySelectorAll('[data-action="filterCategory"]') ) {
      btn.classList.toggle("active", btn.dataset.category === this._category);
    }
    this.#filterDOM();
  }

  /**
   * Assign selected candidate to the requested Overview Favorite Slot.
   * @this {FavoritePickerDialog}
   * @param {PointerEvent} event
   * @param {HTMLElement} target
   */
  static async #onSelectCandidate(event, target) {
    if ( !this.actor?.isOwner ) return;
    const row = target.closest("[data-uuid]");
    if ( !row ) return;
    const { uuid, docType, name, img } = row.dataset;
    await assignOverviewFavoriteSlot(this.actor, this.slotIndex, {
      uuid,
      type: docType || "item",
      cachedName: name || "",
      cachedImg: img || ""
    });
    this.onSelect?.();
    await this.close();
  }
}

/**
 * Helper to assign or clear one of the 5 Overview Favorite Slots on an Actor.
 * @param {Actor} actor
 * @param {number} slotIndex
 * @param {object|null} entry
 * @returns {Promise<Actor>}
 */
export async function assignOverviewFavoriteSlot(actor, slotIndex, entry) {
  const current = Array.from({ length: OVERVIEW_SLOT_COUNT }, (_, idx) => {
    const existing = actor.getFlag(MODULE_ID, "overviewFavorites")?.[idx];
    return existing ? { ...existing } : null;
  });
  current[Math.clamp(slotIndex, 0, OVERVIEW_SLOT_COUNT - 1)] = entry;
  return actor.setFlag(MODULE_ID, "overviewFavorites", current);
}
