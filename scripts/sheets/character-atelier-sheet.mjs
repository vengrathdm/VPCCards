import { AtelierStudioDialog } from "../apps/atelier-studio.mjs";
import { ConditionPickerDialog } from "../apps/condition-picker.mjs";
import { assignOverviewFavoriteSlot, FavoritePickerDialog } from "../apps/favorite-picker.mjs";
import {
  FALLBACK_PORTRAIT_SVG,
  FONT_CHOICES,
  getDefaultCharacterConfig,
  MODULE_ID,
  OVERVIEW_SLOT_COUNT,
  PORTRAIT_FRAMES,
  QUICK_SKILL_KEYS,
  resolveCharacterConfig,
  TEMPLATES
} from "../constants.mjs";

const ROMAN_NUMERALS = ["I", "II", "III", "IV", "V"];

/**
 * Build the `CharacterAtelierSheet` class extending `dnd5e.applications.actor.CharacterActorSheet`.
 * Constructed during `init` after the `dnd5e` system has initialized its application classes.
 * @returns {typeof CharacterActorSheet}
 */
export function createCharacterAtelierSheetClass() {
  const BaseCharacterSheet = dnd5e.applications.actor.CharacterActorSheet;

  class CharacterAtelierSheet extends BaseCharacterSheet {
    /** @override */
    static DEFAULT_OPTIONS = {
      classes: ["vpc-atelier-sheet"],
      position: {
        width: 880,
        height: 980
      },
      window: {
        controls: [
          {
            action: "openAtelierStudio",
            icon: "fa-solid fa-palette",
            label: "VPCCARDS.Header.OpenStudio",
            ownership: "OWNER",
            visible: CharacterAtelierSheet.#canOpenStudio
          }
        ]
      },
      actions: {
        openAtelierStudio: CharacterAtelierSheet.#onOpenAtelierStudio,
        atelierLevelUp: CharacterAtelierSheet.#onAtelierLevelUp,
        atelierCyclePortraitMode: CharacterAtelierSheet.#onCyclePortraitMode,
        atelierCyclePortraitFrame: CharacterAtelierSheet.#onCyclePortraitFrame,
        atelierTogglePortraitDrawer: CharacterAtelierSheet.#onTogglePortraitDrawer,
        atelierTogglePortraitFit: CharacterAtelierSheet.#onTogglePortraitFit,
        atelierBrowseOverviewArt: CharacterAtelierSheet.#onBrowseOverviewArt,
        atelierResetPortrait: CharacterAtelierSheet.#onResetPortrait,
        atelierApplyDamage: CharacterAtelierSheet.#onApplyDamage,
        atelierApplyHeal: CharacterAtelierSheet.#onApplyHeal,
        atelierApplyTempHP: CharacterAtelierSheet.#onApplyTempHP,
        atelierStepMaxBonus: CharacterAtelierSheet.#onStepMaxBonus,
        atelierStepMaxReduction: CharacterAtelierSheet.#onStepMaxReduction,
        atelierSetRollMode: CharacterAtelierSheet.#onSetRollMode,
        atelierRollHitDie: CharacterAtelierSheet.#onRollHitDie,
        atelierAssignSlot: CharacterAtelierSheet.#onAssignSlot,
        atelierUseSlot: CharacterAtelierSheet.#onUseSlot,
        atelierClearSlot: CharacterAtelierSheet.#onClearSlot,
        atelierMoveSlot: CharacterAtelierSheet.#onMoveSlot,
        atelierOpenSlotSheet: CharacterAtelierSheet.#onOpenSlotSheet,
        atelierAddCondition: CharacterAtelierSheet.#onAddCondition
      }
    };

    /**
     * Build PARTS dynamically from `CharacterActorSheet.PARTS` so all native parts, containers,
     * and templates remain intact while inserting `overview` before `details` and upgrading
     * `header` and `specialTraits`.
     */
    static PARTS = (() => {
      const parentParts = foundry.utils.deepClone(BaseCharacterSheet.PARTS);
      const parts = {};
      for ( const [key, part] of Object.entries(parentParts) ) {
        if ( key === "header" ) {
          parts.header = {
            ...part,
            template: TEMPLATES.header
          };
          continue;
        }
        if ( key === "details" ) {
          parts.overview = {
            container: { classes: ["tab-body"], id: "tabs" },
            template: TEMPLATES.overview,
            scrollable: [""]
          };
        }
        if ( key === "specialTraits" ) {
          parts.specialTraits = {
            ...part,
            template: TEMPLATES.specialTraits
          };
          continue;
        }
        parts[key] = part;
      }
      return parts;
    })();

    /**
     * Prepend the new Overview tab ahead of the 7 standard tabs (+ conditional Bastion & Renown).
     */
    static TABS = [
      { tab: "overview", label: "VPCCARDS.Tabs.Overview", icon: "fa-solid fa-id-card-clip" },
      ...BaseCharacterSheet.TABS
    ];

    /**
     * Marker property for fast sheet identification.
     * @type {boolean}
     */
    isCharacterAtelierSheet = true;

    /**
     * Transient live-preview configuration from Atelier Studio before saving.
     * @type {object|null}
     */
    _previewConfig = null;

    /**
     * Whether the Overview portrait framing drawer is currently expanded.
     * @type {boolean}
     */
    _portraitDrawerOpen = false;

    /**
     * Persisted quick Damage / Heal / Temp HP input value for convenient single- or multi-click use.
     * @type {number}
     */
    _hpDeltaAmount = 5;

    /**
     * Optional sheet-level d20 roll advantage mode ("normal" | "advantage" | "disadvantage").
     * @type {string}
     */
    _rollMode = "normal";

    /**
     * Recent rolls recorded for this Actor in the session tray (up to 3 entries).
     * @type {object[]}
     */
    _recentRolls = [];

    /** @override */
    tabGroups = {
      primary: "overview"
    };

    /* -------------------------------------------- */
    /*  Configuration & Live Preview                */
    /* -------------------------------------------- */

    /**
     * Return the active presentation configuration for this Actor.
     * @returns {object}
     */
    getAtelierConfig() {
      return resolveCharacterConfig(this.actor, this._previewConfig);
    }

    /**
     * Update transient live preview configuration from Atelier Studio.
     * @param {object|null} draft
     * @param {object} [options]
     * @param {boolean} [options.fullRender=false]
     */
    setPreviewConfig(draft, { fullRender = false } = {}) {
      this._previewConfig = draft;
      if ( !this.rendered ) return;
      if ( fullRender ) {
        this.render();
      } else {
        this.#applyAtelierPresentation();
      }
    }

    /**
     * Whether the current user can customize this character's presentation.
     * @returns {boolean}
     */
    get canCustomizeAtelier() {
      if ( !this.isEditable ) return false;
      if ( game.user.isGM ) return true;
      return Boolean(game.settings.get(MODULE_ID, "allowPlayerCustomThemes"));
    }

    /** @this {CharacterAtelierSheet} */
    static #canOpenStudio() {
      return this.canCustomizeAtelier;
    }

    /* -------------------------------------------- */
    /*  Rendering & Context Preparation             */
    /* -------------------------------------------- */

    /** @override */
    async _configureRenderOptions(options) {
      if ( options.isFirstRender && !options.tab ) {
        const preferredTab = game.settings.get(MODULE_ID, "defaultTab") || "overview";
        this.tabGroups.primary = preferredTab;
      }
      await super._configureRenderOptions(options);
    }

    /** @override */
    async _preparePartContext(partId, context, options) {
      context = await super._preparePartContext(partId, context, options);
      switch ( partId ) {
        case "header":
          return this._prepareAtelierHeaderContext(context, options);
        case "overview":
          return this._prepareOverviewContext(context, options);
        case "specialTraits":
          return this._prepareEnhancedSpecialTraitsContext(context, options);
        default:
          return context;
      }
    }

    /**
     * Augment persistent header context with subclass info, smart Level Up status, and Studio access.
     * @param {object} context
     * @param {object} options
     * @returns {Promise<object>}
     */
    async _prepareAtelierHeaderContext(context, options) {
      context.atelierHeader = this.#buildAdvancementHeaderMeta();
      return context;
    }

    /**
     * Build advancement, Level Up, and customization metadata shared by the persistent header and Overview banner.
     * Respects `levelingMode` (`noxp` milestone, `xp`, `xpBoons`) and `CONFIG.DND5E.maxLevel`.
     * @returns {object}
     */
    #buildAdvancementHeaderMeta() {
      const classes = Object.values(this.actor.classes ?? {})
        .sort((a, b) => b.system.levels - a.system.levels);
      const subclassesLabel = classes
        .map(c => c.subclass?.name)
        .filter(Boolean)
        .join(" / ");

      const maxLevel = CONFIG.DND5E.maxLevel ?? 20;
      const level = this.actor.system.details.level ?? 0;
      const atMaxLevel = level >= maxLevel;
      const levelingMode = game.settings.get("dnd5e", "levelingMode");
      const xp = this.actor.system.details.xp ?? {};
      const usesXP = levelingMode !== "noxp";
      const levelUpReady = usesXP && !atMaxLevel && Number.isFinite(xp.max) && (xp.value >= xp.max);

      let levelUpTooltip = game.i18n.localize("VPCCARDS.Header.LevelUp");
      if ( atMaxLevel ) levelUpTooltip = game.i18n.localize("VPCCARDS.Header.MaxLevelReached");
      else if ( !usesXP ) levelUpTooltip = game.i18n.localize("VPCCARDS.Header.LevelUpMilestone");
      else if ( levelUpReady ) levelUpTooltip = game.i18n.localize("VPCCARDS.Header.LevelUpReady");

      return {
        subclassesLabel,
        showLevelUp: this.isEditable && !atMaxLevel,
        atMaxLevel,
        levelUpReady,
        levelUpTooltip,
        canCustomize: this.canCustomizeAtelier
      };
    }

    /**
     * Prepare complete context for the new Overview Dashboard tab (Section 5).
     * @param {object} context
     * @param {object} options
     * @returns {Promise<object>}
     */
    async _prepareOverviewContext(context, options) {
      const config = this.getAtelierConfig();
      const { attributes, details, skills, abilities } = this.actor.system;
      const headerMeta = this.#buildAdvancementHeaderMeta();

      // Identity & Class line
      const speciesName = details.race instanceof Item ? details.race.name : (details.race || "");
      const bgName = details.background instanceof Item ? details.background.name : (details.background || "");
      const identityParts = [speciesName, bgName].filter(Boolean);
      const classLine = Object.values(this.actor.classes ?? {})
        .sort((a, b) => b.system.levels - a.system.levels)
        .map(c => c.subclass ? `${c.name} (${c.subclass.name}) ${c.system.levels}` : `${c.name} ${c.system.levels}`)
        .join(" / ");

      // 5.1 Portrait (independent from sidebar portrait)
      const portrait = await this.#prepareOverviewPortrait(context, config);

      // 5.2 Vitality, HP, Max Bonus, Max Reduction & Hit Dice by denomination
      const hp = attributes.hp ?? {};
      const hpSource = this.actor.system._source.attributes.hp ?? {};
      const tempmax = Number(hpSource.tempmax) || 0;
      const maxReduction = tempmax < 0 ? Math.abs(tempmax) : 0;
      const positiveTempMax = tempmax > 0 ? tempmax : 0;
      const effectiveMax = hp.effectiveMax ?? hp.max ?? 0;
      const hpValue = hp.value ?? 0;
      const hpPct = hp.pct ?? (effectiveMax ? Math.clamp((hpValue / effectiveMax) * 100, 0, 100) : 0);
      const bloodiedThreshold = hp.bloodied ?? CONFIG.DND5E.bloodied?.threshold ?? 50;

      const hdByDenom = new Map();
      for ( const cls of this.actor.system.attributes?.hd?.classes ?? [] ) {
        const denom = cls.system.hd.denomination;
        const faces = Number(denom.slice(1)) || 0;
        const entry = hdByDenom.get(denom) ?? { denomination: denom, faces, available: 0, max: 0 };
        entry.available += cls.system.hd.value ?? 0;
        entry.max += cls.system.hd.max ?? cls.system.levels ?? 0;
        hdByDenom.set(denom, entry);
      }
      const hitDice = Array.from(hdByDenom.values())
        .sort((a, b) => b.faces - a.faces)
        .map(hd => ({
          ...hd,
          tooltip: game.i18n.format("VPCCARDS.Overview.Vitality.SpendHitDie", { denom: hd.denomination })
        }));

      // Death Saves (when at 0 HP)
      const death = { success: [], failure: [] };
      for ( const kind of ["success", "failure"] ) {
        for ( let n = 1; n <= 3; n++ ) {
          const filled = (attributes.death?.[kind] ?? 0) >= n;
          const classes = ["pip"];
          if ( filled ) classes.push("filled");
          if ( kind === "failure" ) classes.push("failure");
          death[kind].push({
            n,
            filled,
            tooltip: `DND5E.DeathSave${kind.capitalize()}Label`,
            label: `${kind} ${n}`,
            classes: classes.join(" ")
          });
        }
      }

      // 5.3 Combat Statistics & All Saving Throws
      const units = attributes.movement?.units || dnd5e.utils.defaultUnits?.("length") || "ft";
      const speedsList = [];
      for ( const [k, mCfg] of Object.entries(CONFIG.DND5E.movementTypes ?? {}) ) {
        if ( mCfg.hidden ) continue;
        const val = attributes.movement?.speeds?.[k] ?? 0;
        if ( (k !== "walk") && !val ) continue;
        let label = mCfg.label;
        if ( (k === "fly") && attributes.movement?.hover ) {
          label = `${label} (${game.i18n.localize("VPCCARDS.SpecialTraits.SensesMovement.Hover")})`;
        }
        speedsList.push({ key: k, label, value: val, units });
      }
      const primarySpeed = speedsList[0] ?? {
        label: CONFIG.DND5E.movementTypes?.walk?.label ?? game.i18n.localize("VPCCARDS.Overview.Combat.Speed"),
        value: attributes.movement?.speeds?.walk ?? 0,
        units
      };
      const secondarySpeeds = speedsList.slice(1).filter(s => s.value > 0);

      const saves = Object.entries(abilities ?? {}).map(([key, ab]) => ({
        key,
        label: CONFIG.DND5E.abilities[key]?.label ?? key.toUpperCase(),
        abbr: CONFIG.DND5E.abilities[key]?.abbreviation ?? key.toUpperCase(),
        mod: ab.save?.value ?? ab.mod ?? 0,
        hover: CONFIG.DND5E.proficiencyLevels[ab.proficient] ?? "",
        profClass: this.constructor.PROFICIENCY_CLASSES[ab.proficient] ?? "none"
      }));
      if ( this.actor.statuses.has(CONFIG.specialStatusEffects.CONCENTRATING) ) {
        saves.push({
          key: "concentration",
          isConcentration: true,
          label: game.i18n.localize("DND5E.Concentration"),
          abbr: game.i18n.localize("DND5E.Concentration"),
          mod: attributes.concentration?.save ?? 0,
          hover: game.i18n.localize("DND5E.Concentration"),
          profClass: "full"
        });
      }

      // 5.4 Five Quick Skill Rolls (Perception, Investigation, Insight, Stealth, Athletics)
      const quickSkills = QUICK_SKILL_KEYS
        .filter(key => key in (skills ?? {}))
        .map(key => {
          const sk = skills[key];
          const skCfg = CONFIG.DND5E.skills[key] ?? {};
          const abCfg = CONFIG.DND5E.abilities[sk.ability] ?? {};
          return {
            key,
            label: skCfg.label ?? key,
            abilityAbbr: abCfg.abbreviation ?? sk.ability?.toUpperCase() ?? "",
            total: sk.total ?? 0,
            passive: sk.passive ?? (10 + (sk.total ?? 0)),
            hover: CONFIG.DND5E.proficiencyLevels[sk.value] ?? "",
            profClass: this.constructor.PROFICIENCY_CLASSES[sk.value] ?? "none",
            reference: skCfg.reference ?? ""
          };
        });

      // 5.5 Five Customizable Favorite Slots
      const favoriteSlots = await this.#prepareOverviewFavoriteSlots();

      context.overview = {
        ...headerMeta,
        showRests: game.user.isGM || (this.actor.isOwner && game.settings.get("dnd5e", "allowRests")),
        identityLine: identityParts.join(" • "),
        classLine,
        panels: config.overviewPanels,
        portrait,
        portraitDrawerOpen: this._portraitDrawerOpen,
        hpDeltaAmount: this._hpDeltaAmount,
        hp: {
          value: hpValue,
          max: hp.max ?? 0,
          effectiveMax,
          showBaseMax: effectiveMax !== (hp.max ?? 0),
          temp: hp.temp || "",
          tempNum: hp.temp ?? 0,
          tempPct: effectiveMax ? Math.clamp(((hp.temp ?? 0) / effectiveMax) * 100, 0, 100) : 0,
          maxBonus: hpSource.bonuses?.overall ?? "",
          maxBonusNum: Number(hpSource.bonuses?.overall) || 0,
          maxReduction,
          positiveTempMax,
          hasReduction: maxReduction > 0,
          pct: Math.clamp(hpPct, 0, 100),
          isBloodied: (effectiveMax > 0) && (hpValue > 0) && (hpPct <= bloodiedThreshold),
          isDown: (effectiveMax > 0) && (hpValue <= 0)
        },
        death,
        hitDice,
        primarySpeed,
        secondarySpeeds,
        saves,
        quickSkills,
        favoriteSlots
      };

      return context;
    }

    /**
     * Prepare the Overview portrait settings and resolved image/video source.
     * @param {object} context
     * @param {object} config
     * @returns {Promise<object>}
     */
    async #prepareOverviewPortrait(context, config) {
      const pCfg = config.overviewPortrait ?? getDefaultCharacterConfig().overviewPortrait;
      const nativePortrait = await this._preparePortrait(context);
      const tokenDoc = this.actor.isToken ? this.token : this.actor.prototypeToken;
      const defaultArtwork = Actor.implementation.getDefaultArtwork?.(this.actor._source)?.img;

      let src = nativePortrait.src;
      let modeLabelKey = "VPCCARDS.Overview.Portrait.ModePreferred";
      let nativeEditPath = nativePortrait.path;
      let nativeEditType = nativePortrait.type;
      let nativeAction = nativePortrait.action;

      if ( pCfg.mode === "portrait" ) {
        src = this.actor.img || "";
        modeLabelKey = "VPCCARDS.Overview.Portrait.ModePortrait";
        nativeEditPath = "img";
        nativeEditType = "image";
        nativeAction = "editImage";
      } else if ( pCfg.mode === "token" ) {
        src = tokenDoc?.texture?.src || nativePortrait.src || "";
        modeLabelKey = "VPCCARDS.Overview.Portrait.ModeToken";
        nativeEditPath = this.actor.isToken ? "token.texture.src" : "prototypeToken.texture.src";
        nativeEditType = "imagevideo";
        nativeAction = tokenDoc?.randomImg ? "configurePrototypeToken" : "editImage";
      } else if ( pCfg.mode === "custom" ) {
        src = pCfg.customSrc || nativePortrait.src || "";
        modeLabelKey = "VPCCARDS.Overview.Portrait.ModeCustom";
        nativeEditPath = "";
      }

      if ( !src || (src === defaultArtwork && !this.actor.img) ) {
        src = src || FALLBACK_PORTRAIT_SVG;
      }

      const isVideo = foundry.helpers.media.VideoHelper.hasVideoExtension(src);

      return {
        src,
        fallbackSrc: FALLBACK_PORTRAIT_SVG,
        isVideo,
        mode: pCfg.mode || "preferred",
        modeLabel: game.i18n.localize(modeLabelKey),
        frame: pCfg.frame in PORTRAIT_FRAMES ? pCfg.frame : "gilded-arch",
        fit: pCfg.fit === "contain" ? "contain" : "cover",
        scale: Number.isFinite(Number(pCfg.scale)) ? Math.clamp(Number(pCfg.scale), 0.5, 2.5) : 1,
        offsetX: Number.isFinite(Number(pCfg.offsetX)) ? Math.clamp(Number(pCfg.offsetX), -50, 50) : 0,
        offsetY: Number.isFinite(Number(pCfg.offsetY)) ? Math.clamp(Number(pCfg.offsetY), -50, 50) : 0,
        nativeEditPath,
        nativeEditType,
        nativeAction
      };
    }

    /**
     * Prepare the 5 Overview Relic Favorite Slots with graceful broken-reference handling.
     * @returns {Promise<object[]>}
     */
    async #prepareOverviewFavoriteSlots() {
      const rawSlots = this.actor.getFlag(MODULE_ID, "overviewFavorites") ?? [];
      const slots = [];

      for ( let i = 0; i < OVERVIEW_SLOT_COUNT; i++ ) {
        const entry = rawSlots[i] ?? null;
        const base = {
          index: i,
          numeral: ROMAN_NUMERALS[i] ?? `${i + 1}`,
          isFirst: i === 0,
          isLast: i === (OVERVIEW_SLOT_COUNT - 1)
        };

        if ( !entry?.uuid ) {
          slots.push({ ...base, isEmpty: true, occupied: false });
          continue;
        }

        let doc = null;
        try {
          doc = await fromUuid(entry.uuid, { relative: this.actor });
        } catch {
          doc = null;
        }

        const parentItem = doc instanceof dnd5e.documents.Item5e ? doc : doc?.item;
        if ( !doc || (parentItem && this.actor.hiddenItems?.has(parentItem.id)) ) {
          slots.push({
            ...base,
            isEmpty: false,
            isMissing: true,
            occupied: true,
            uuid: entry.uuid,
            missingText: game.i18n.format("VPCCARDS.Overview.Favorites.MissingSubtitle", {
              name: entry.cachedName || entry.uuid
            })
          });
          continue;
        }

        let favData = null;
        try {
          if ( doc instanceof dnd5e.documents.Item5e ) favData = await doc.system.getFavoriteData?.();
          else if ( typeof doc.getFavoriteData === "function" ) favData = await doc.getFavoriteData();
        } catch {
          favData = null;
        }

        const name = favData?.title || doc.name || entry.cachedName || "Unknown";
        const img = favData?.img || doc.img || entry.cachedImg || "icons/svg/item-bag.svg";
        const subtitleRaw = favData?.subtitle;
        const subtitle = Array.isArray(subtitleRaw) ? subtitleRaw.filter(Boolean).join(" &bull; ") : (subtitleRaw || "");

        let badge = "";
        if ( favData?.uses?.max && !favData.uses.hidden ) {
          badge = `${Math.round(favData.uses.value ?? 0)}/${favData.uses.max}`;
        } else if ( favData?.modifier !== undefined ) {
          const modNum = Number(String(favData.modifier).replace(/\s+/g, ""));
          badge = Number.isNaN(modNum) ? String(favData.modifier) : (modNum >= 0 ? `+${modNum}` : `${modNum}`);
        } else if ( favData?.save?.dc?.value ) {
          badge = `DC ${favData.save.dc.value}`;
        } else if ( favData?.quantity > 1 ) {
          badge = `×${favData.quantity}`;
        }

        let glyph = "❖";
        if ( parentItem?.type === "spell" ) glyph = "✦";
        else if ( parentItem?.system?.isPhysical ) glyph = "†";
        else if ( parentItem?.type === "feat" ) glyph = "♪";

        slots.push({
          ...base,
          isEmpty: false,
          isMissing: false,
          occupied: true,
          uuid: entry.uuid,
          fullUuid: parentItem?.uuid ?? doc.uuid,
          itemId: parentItem?.id ?? null,
          glyph,
          name,
          img,
          subtitle,
          badge
        });
      }

      return slots;
    }

    /**
     * Prepare context for the enhanced Special Traits tab (Section 12), combining 100% of native
     * character flags & global bonus fields with categorized Trait Reference, Defenses, Senses, and Speeds.
     * @param {object} context
     * @param {object} options
     * @returns {Promise<object>}
     */
    async _prepareEnhancedSpecialTraitsContext(context, options) {
      context = await super._prepareSpecialTraitsContext(context, options);
      const traitsMap = this._prepareTraits(context);
      const { attributes } = this.actor.system;

      // 12.1 Categorize all feature/trait items on the character
      const buckets = {
        class: { label: "VPCCARDS.SpecialTraits.Categories.Class", items: [] },
        subclass: { label: "VPCCARDS.SpecialTraits.Categories.Subclass", items: [] },
        species: { label: "VPCCARDS.SpecialTraits.Categories.Species", items: [] },
        feat: { label: "VPCCARDS.SpecialTraits.Categories.Feat", items: [] },
        background: { label: "VPCCARDS.SpecialTraits.Categories.Background", items: [] },
        other: { label: "VPCCARDS.SpecialTraits.Categories.Other", items: [] }
      };

      for ( const item of context.itemCategories?.features ?? [] ) {
        const rootItem = item.system?.advancementRootItem;
        const subtype = item.system?.type?.value;
        const entry = { id: item.id, uuid: item.uuid, name: item.name, img: item.img || "icons/svg/book.svg" };

        if ( rootItem?.type === "subclass" || subtype === "subclass" ) buckets.subclass.items.push(entry);
        else if ( rootItem?.type === "class" || subtype === "class" ) buckets.class.items.push(entry);
        else if ( rootItem?.type === "race" || subtype === "race" ) buckets.species.items.push(entry);
        else if ( rootItem?.type === "background" || subtype === "background" ) buckets.background.items.push(entry);
        else if ( subtype === "feat" ) buckets.feat.items.push(entry);
        else buckets.other.items.push(entry);
      }

      // 12.2 Read-only calculated summary (distinct from editable global bonus formulas below)
      const fmtMod = n => ((Number(n) || 0) >= 0 ? `+${Number(n) || 0}` : `${Number(n) || 0}`);
      const calculatedSummary = [
        { label: "VPCCARDS.SpecialTraits.CalculatedVsFormula.ArmorClassTotal", value: attributes.ac?.value ?? "—" },
        { label: "VPCCARDS.SpecialTraits.CalculatedVsFormula.InitiativeTotal", value: fmtMod(attributes.init?.total ?? 0) },
        { label: "VPCCARDS.SpecialTraits.CalculatedVsFormula.PrimarySpellAttack", value: fmtMod(attributes.spell?.attack ?? 0) },
        { label: "VPCCARDS.SpecialTraits.CalculatedVsFormula.PrimarySpellDC", value: attributes.spell?.dc ?? "—" }
      ];

      // 12.3 Defenses (including Condition Immunities even in Play mode)
      const ciData = this.actor.system.traits?.ci;
      const ciPills = [];
      for ( const key of ciData?.value ?? [] ) {
        ciPills.push({ label: dnd5e.documents.Trait.keyLabel(key, { trait: "ci" }) ?? key, color: "green" });
      }
      if ( ciData?.custom ) {
        dnd5e.utils.splitSemicolons(ciData.custom).forEach(label => ciPills.push({ label, color: "green" }));
      }
      const drPills = this.actor.hasConditionEffect?.("petrification")
        ? [{ label: game.i18n.localize("DND5E.DAMAGE.All"), color: "green" }]
        : (traitsMap.dr ?? []).map(p => ({ ...p, color: "green" }));

      const diRaw = this.actor.system.traits?.di;
      const diPills = [];
      for ( const key of diRaw?.value ?? [] ) {
        diPills.push({ label: dnd5e.documents.Trait.keyLabel(key, { trait: "di" }) ?? key, color: "green" });
      }
      if ( diRaw?.custom ) {
        dnd5e.utils.splitSemicolons(diRaw.custom).forEach(label => diPills.push({ label, color: "green" }));
      }

      const defenses = [
        { traitKey: "dr", label: "VPCCARDS.SpecialTraits.Defenses.Resistances", pills: drPills },
        { traitKey: "di", label: "VPCCARDS.SpecialTraits.Defenses.Immunities", pills: diPills },
        { traitKey: "dv", label: "VPCCARDS.SpecialTraits.Defenses.Vulnerabilities", pills: (traitsMap.dv ?? []).map(p => ({ ...p, color: "maroon" })) },
        { traitKey: "ci", label: "VPCCARDS.SpecialTraits.Defenses.ConditionImmunities", pills: ciPills },
        { traitKey: "dm", label: "VPCCARDS.SpecialTraits.Defenses.DamageModification", pills: traitsMap.dm ?? [] }
      ];

      // 12.4 Senses & Movement
      const moveUnits = attributes.movement?.units || "ft";
      const senseUnits = attributes.senses?.units || moveUnits;
      const movements = Object.entries(CONFIG.DND5E.movementTypes ?? {})
        .filter(([, cfg]) => !cfg.hidden)
        .map(([k, cfg]) => {
          let label = cfg.label;
          if ( (k === "fly") && attributes.movement?.hover ) {
            label = `${label} (${game.i18n.localize("VPCCARDS.SpecialTraits.SensesMovement.Hover")})`;
          }
          return { key: k, label, value: attributes.movement?.speeds?.[k] ?? 0, units: moveUnits };
        });

      const senses = this._prepareSenses(context).map(s => ({ ...s, units: s.value ? senseUnits : "" }));

      context.specialRef = {
        traitCategories: Object.values(buckets),
        calculatedSummary,
        defenses,
        movements,
        senses
      };

      return context;
    }

    /* -------------------------------------------- */
    /*  Post-Render Enhancements & Listeners        */
    /* -------------------------------------------- */

    /** @override */
    async _onRender(context, options) {
      await super._onRender(context, options);
      if ( this.actor.limited ) return;

      this.#applyAtelierPresentation();
      this.#bindOverviewListeners();
      this.#enhanceDetailsTab(context);
      this.#enhanceSidebarWidgets(context);
      this.#enhanceEffectsTab();
      this.#enhanceBiographyTab();
    }

    /**
     * Apply scoped theme, layout, density, palette, custom background, and typography CSS variables
     * directly to `this.element` so no other Foundry window or sheet is affected.
     */
    #applyAtelierPresentation() {
      if ( !this.element ) return;
      const config = this.getAtelierConfig();
      const palette = config.customColors?.enabled
        ? config.customColors
        : (config.themeDef?.palette ?? {});

      this.element.dataset.vpcTheme = config.effectiveTheme;
      this.element.dataset.vpcLayout = config.effectiveLayout;
      this.element.dataset.vpcDensity = config.density || "normal";
      this.element.dataset.vpcScheme = config.themeDef?.colorScheme || "dark";

      const style = this.element.style;
      if ( palette.accent ) style.setProperty("--vpc-accent", palette.accent);
      if ( palette.accentAlt ) style.setProperty("--vpc-accent-alt", palette.accentAlt);
      if ( palette.surface ) style.setProperty("--vpc-surface", palette.surface);
      if ( palette.background ) style.setProperty("--vpc-bg", palette.background);
      if ( palette.border ) style.setProperty("--vpc-border", palette.border);
      if ( palette.text ) style.setProperty("--vpc-text", palette.text);
      if ( palette.textMuted ) style.setProperty("--vpc-text-muted", palette.textMuted);

      const hFont = FONT_CHOICES.heading[config.typography?.headingFont]?.stack ?? FONT_CHOICES.heading.modesto.stack;
      const bFont = FONT_CHOICES.body[config.typography?.bodyFont]?.stack ?? FONT_CHOICES.body.roboto.stack;
      const scale = Math.clamp(Number(config.typography?.scale) || 100, 85, 115) / 100;
      style.setProperty("--vpc-font-heading", hFont);
      style.setProperty("--vpc-font-body", bFont);
      style.setProperty("--vpc-font-scale", String(scale));
      style.setProperty("--vpc-font-weight", config.typography?.weight || "normal");

      if ( config.customBackground?.src ) {
        const escaped = config.customBackground.src.replace(/"/g, '\\"');
        style.setProperty("--vpc-custom-bg-image", `url("${escaped}")`);
        style.setProperty("--vpc-custom-bg-opacity", String(config.customBackground.opacity ?? 0.35));
        this.element.classList.add("vpc-has-custom-bg");
      } else {
        style.removeProperty("--vpc-custom-bg-image");
        style.removeProperty("--vpc-custom-bg-opacity");
        this.element.classList.remove("vpc-has-custom-bg");
      }
    }

    /**
     * Attach listeners specific to the Overview Dashboard controls (portrait sliders,
     * fallback image guard, Max HP Bonus/Reduction inputs, Damage/Heal Enter key, and slot drag-reorder).
     */
    #bindOverviewListeners() {
      const overviewEl = this.element.querySelector('[data-application-part="overview"]');
      if ( !overviewEl ) return;

      // Graceful image error fallback
      const overviewImg = overviewEl.querySelector("img.vpc-overview-img");
      if ( overviewImg ) {
        overviewImg.addEventListener("error", () => {
          if ( overviewImg.src !== FALLBACK_PORTRAIT_SVG ) {
            overviewImg.src = FALLBACK_PORTRAIT_SVG;
          }
        }, { once: true });
      }

      if ( !this.isEditable ) return;

      // Live portrait zoom/pan sliders (preview smoothly on input, persist to flags on change)
      for ( const slider of overviewEl.querySelectorAll("[data-portrait-adjust]") ) {
        slider.addEventListener("input", event => {
          event.stopPropagation();
          const prop = event.currentTarget.dataset.portraitAdjust;
          const val = Number(event.currentTarget.value);
          const stage = overviewEl.querySelector(".vpc-portrait-stage");
          if ( !stage ) return;
          if ( prop === "scale" ) stage.style.setProperty("--vpc-portrait-scale", String(val));
          else if ( prop === "offsetX" ) stage.style.setProperty("--vpc-portrait-x", `${val}%`);
          else if ( prop === "offsetY" ) stage.style.setProperty("--vpc-portrait-y", `${val}%`);
        });
        slider.addEventListener("change", async event => {
          event.stopPropagation();
          const prop = event.currentTarget.dataset.portraitAdjust;
          const val = Number(event.currentTarget.value);
          await this.#updateOverviewPortraitFlag({ [prop]: val });
        });
      }

      // Max HP Bonus (`bonuses.overall`) & Max HP Reduction (negative `tempmax`)
      for ( const hpInput of overviewEl.querySelectorAll("[data-atelier-hp]") ) {
        hpInput.addEventListener("change", async event => {
          event.stopPropagation();
          const mode = event.currentTarget.dataset.atelierHp;
          const raw = event.currentTarget.value.trim();

          if ( mode === "maxBonus" ) {
            const clone = this.actor.clone({ "system.attributes.hp.bonuses.overall": raw });
            const oldMax = this.actor.system.attributes.hp.effectiveMax ?? 0;
            const newMax = clone.system.attributes.hp.effectiveMax ?? 0;
            const maxDelta = newMax - oldMax;
            const curVal = this.actor.system.attributes.hp.value ?? 0;
            const nextVal = maxDelta > 0 ? curVal + maxDelta : Math.min(curVal, newMax);
            await this.actor.update({
              "system.attributes.hp.bonuses.overall": raw,
              "system.attributes.hp.value": Math.max(nextVal, 0)
            });
          } else if ( mode === "maxReduction" ) {
            const reduction = Math.max(0, Math.round(Number(raw) || 0));
            const nextTempMax = reduction > 0 ? -reduction : 0;
            const baseMax = this.actor.system.attributes.hp.max ?? 0;
            const nextEffectiveMax = Math.max(baseMax + nextTempMax, 0);
            const curVal = this.actor.system.attributes.hp.value ?? 0;
            await this.actor.update({
              "system.attributes.hp.tempmax": nextTempMax,
              "system.attributes.hp.value": Math.min(curVal, nextEffectiveMax)
            });
          }
        });
      }

      // Prevent unbound Damage/Heal/TempHP delta inputs anywhere on the sheet from triggering form submit
      for ( const deltaInput of this.element.querySelectorAll(".vpc-hp-delta-input") ) {
        deltaInput.addEventListener("input", event => {
          event.stopPropagation();
          const n = Math.abs(Math.round(Number(event.currentTarget.value)));
          if ( Number.isFinite(n) && (n > 0) ) this._hpDeltaAmount = n;
        });
        deltaInput.addEventListener("change", event => event.stopPropagation());
        deltaInput.addEventListener("keydown", event => {
          if ( event.key === "Enter" ) {
            event.preventDefault();
            event.stopPropagation();
          }
        });
      }

      // Right-click on occupied Overview Favorite Slot opens source Item sheet
      for ( const slotEl of overviewEl.querySelectorAll(".vpc-relic-slot[data-slot-index]") ) {
        slotEl.addEventListener("contextmenu", async event => {
          const idx = Number(slotEl.dataset.slotIndex);
          const raw = this.actor.getFlag(MODULE_ID, "overviewFavorites")?.[idx];
          if ( !raw?.uuid ) return;
          event.preventDefault();
          const doc = await fromUuid(raw.uuid, { relative: this.actor });
          const item = doc instanceof dnd5e.documents.Item5e ? doc : doc?.item;
          if ( item?.sheet ) this._openDocumentSheet(item);
        });

        // Drag start for reordering Overview Favorite Slots
        slotEl.addEventListener("dragstart", event => {
          const idx = Number(slotEl.dataset.slotIndex);
          const raw = this.actor.getFlag(MODULE_ID, "overviewFavorites")?.[idx];
          if ( !raw?.uuid ) return;
          event.stopPropagation();
          event.dataTransfer.setData("application/json", JSON.stringify({
            vpccards: { action: "reorderOverviewSlot", fromIndex: idx }
          }));
          event.dataTransfer.effectAllowed = "move";
        });
      }
    }

    /**
     * Non-destructively enrich the native Details tab with Character Alignment (Section 6.4)
     * and a dedicated Passive Checks summary bar (Section 6.5).
     * @param {object} context
     */
    #enhanceDetailsTab(context) {
      const detailsEl = this.element.querySelector('[data-application-part="details"]');
      if ( !detailsEl ) return;

      // 1. Inject Alignment pill into `.pills-lg` if not already present
      const pillsLg = detailsEl.querySelector(".pills-lg");
      if ( pillsLg && !pillsLg.querySelector(".vpc-alignment-pill") ) {
        const alignmentVal = this.actor.system.details?.alignment ?? "";
        const alignmentSrc = this.actor._source.system?.details?.alignment ?? "";
        const pill = document.createElement("div");
        pill.className = "pill-lg texture vpc-alignment-pill";
        pill.innerHTML = `
          <div class="gold-icon vpc-alignment-icon"><i class="fa-solid fa-scale-balanced" inert></i></div>
          <div class="name name-stacked">
            <span class="subtitle">${game.i18n.localize("VPCCARDS.Details.Alignment")}</span>
            ${this.isEditable && this.isEditMode
              ? `<input type="text" name="system.details.alignment" class="uninput vpc-alignment-input"
                        value="${foundry.utils.escapeHTML(alignmentSrc)}"
                        placeholder="${game.i18n.localize("VPCCARDS.Details.AlignmentUnset")}">`
              : `<span class="title">${foundry.utils.escapeHTML(alignmentVal) || game.i18n.localize("VPCCARDS.Details.AlignmentUnset")}</span>`
            }
          </div>
        `;
        pillsLg.append(pill);
      }

      // 2. Inject Passive Checks summary strip (`prc`, `inv`, `ins` + notable passives)
      const rightCol = detailsEl.querySelector(":scope > .right");
      if ( rightCol && !rightCol.querySelector(".vpc-passive-strip") ) {
        const skills = this.actor.system.skills ?? {};
        const passiveKeys = ["prc", "inv", "ins"];
        for ( const [k, sk] of Object.entries(skills) ) {
          if ( !passiveKeys.includes(k) && (sk.passive !== (10 + sk.total)) ) passiveKeys.push(k);
        }
        const chips = passiveKeys
          .filter(k => k in skills)
          .map(k => {
            const label = CONFIG.DND5E.skills[k]?.label ?? k.toUpperCase();
            return `<span class="vpc-passive-chip"><span>${foundry.utils.escapeHTML(label)}</span><strong>${skills[k].passive}</strong></span>`;
          }).join("");

        if ( chips ) {
          const strip = document.createElement("div");
          strip.className = "vpc-passive-strip";
          strip.innerHTML = `
            <span class="vpc-passive-heading"><i class="fa-solid fa-eye" inert></i> ${game.i18n.localize("VPCCARDS.Details.PassiveSenses")}</span>
            <div class="vpc-passive-chips">${chips}</div>
          `;
          const firstTop = rightCol.querySelector(":scope > .top");
          if ( firstTop ) firstTop.after(strip);
          else rightCol.prepend(strip);
        }
      }
    }

    /**
     * Render optional Passive Senses and Active Conditions mini-widgets inside the persistent left sidebar (Section 4).
     */
    #enhanceSidebarWidgets() {
      const sidebarEl = this.element.querySelector('[data-application-part="sidebar"]');
      if ( !sidebarEl ) return;
      sidebarEl.querySelectorAll(".vpc-sidebar-extra").forEach(el => el.remove());

      const config = this.getAtelierConfig();
      const favBlock = sidebarEl.querySelector(".favorites");
      if ( !favBlock ) return;

      if ( config.sidebarExtras?.showPassives ) {
        const skills = this.actor.system.skills ?? {};
        const items = ["prc", "inv", "ins"]
          .filter(k => k in skills)
          .map(k => `<span class="vpc-sb-pill"><span>${foundry.utils.escapeHTML(CONFIG.DND5E.skills[k]?.label ?? k)}</span><strong>${skills[k].passive}</strong></span>`)
          .join("");
        if ( items ) {
          const box = document.createElement("div");
          box.className = "vpc-sidebar-extra";
          box.innerHTML = `<h4 class="roboto-upper">${game.i18n.localize("VPCCARDS.Details.PassiveSenses")}</h4><div class="vpc-sb-pills">${items}</div>`;
          favBlock.before(box);
        }
      }

      if ( config.sidebarExtras?.showConditions ) {
        const activeConds = [];
        for ( const status of this.actor.statuses ?? [] ) {
          const cCfg = CONFIG.DND5E.conditionTypes?.[status];
          if ( !cCfg || cCfg.pseudo ) continue;
          const lvl = cCfg.levels ? this.actor.system.conditions?.[status] : null;
          activeConds.push(lvl ? `${cCfg.name} ${lvl}` : cCfg.name);
        }
        if ( activeConds.length ) {
          const box = document.createElement("div");
          box.className = "vpc-sidebar-extra vpc-sidebar-conditions";
          box.innerHTML = `<h4 class="roboto-upper">${game.i18n.localize("DND5E.Conditions")}</h4><div class="vpc-sb-pills">${
            activeConds.map(n => `<span class="vpc-sb-cond">${foundry.utils.escapeHTML(n)}</span>`).join("")
          }</div>`;
          favBlock.before(box);
        }
      }
    }

    /**
     * Inject the dedicated "Add Condition" button into the Effects tab Conditions card header (Section 10.5).
     */
    #enhanceEffectsTab() {
      if ( !this.isEditable ) return;
      const effectsPart = this.element.querySelector('[data-application-part="effects"]');
      if ( !effectsPart ) return;
      const condList = effectsPart.querySelector(".conditions-list");
      const header = condList?.closest(".items-section")?.querySelector(".items-header");
      if ( header && !header.querySelector(".vpc-add-condition-btn") ) {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "vpc-btn vpc-btn-subtle vpc-add-condition-btn always-interactive";
        btn.dataset.action = "atelierAddCondition";
        btn.innerHTML = `<i class="fa-solid fa-plus" inert></i><span>${game.i18n.localize("VPCCARDS.Effects.AddCondition")}</span>`;
        header.append(btn);
      }
    }

    /**
     * Append optional non-destructive Chronicle & Campaign Notes to the Biography tab (Section 11.3).
     * Stored in `flags.vpccards.notes` so native biography fields remain untouched.
     */
    #enhanceBiographyTab() {
      const bioPart = this.element.querySelector('[data-application-part="biography"]');
      if ( !bioPart || bioPart.querySelector(".vpc-chronicle-notes") ) return;

      const notesVal = this.actor.getFlag(MODULE_ID, "notes") ?? "";
      if ( !this.isEditable && !notesVal ) return;

      const wrapper = document.createElement("div");
      wrapper.className = "vpc-chronicle-notes";
      wrapper.innerHTML = `
        <h3 class="icon">
          <i class="fa-solid fa-scroll" inert></i>
          <span class="roboto-upper">${game.i18n.localize("VPCCARDS.Biography.ChronicleNotes")}</span>
        </h3>
        <p class="vpc-chronicle-hint">${game.i18n.localize("VPCCARDS.Biography.ChronicleHint")}</p>
        ${this.isEditable
          ? `<textarea name="flags.${MODULE_ID}.notes" class="vpc-chronicle-textarea"
                       placeholder="${game.i18n.localize("VPCCARDS.Biography.ChroniclePlaceholder")}">${foundry.utils.escapeHTML(notesVal)}</textarea>`
          : `<div class="vpc-chronicle-readonly">${foundry.utils.escapeHTML(notesVal)}</div>`
        }
      `;
      bioPart.append(wrapper);
    }

    /* -------------------------------------------- */
    /*  Drag & Drop onto Overview Favorite Slots    */
    /* -------------------------------------------- */

    /** @override */
    _defaultDropBehavior(event, data) {
      if ( event.target?.closest?.(".vpc-relic-slot") && ["Item", "Activity"].includes(data?.type) ) {
        return "link";
      }
      return super._defaultDropBehavior(event, data);
    }

    /** @override */
    async _onDrop(event) {
      const slotEl = event.target?.closest?.(".vpc-relic-slot[data-slot-index]");
      if ( !slotEl ) return super._onDrop(event);
      if ( !this.isEditable ) return;

      const targetIndex = Number(slotEl.dataset.slotIndex);
      const rawData = event.dataTransfer.getData("application/json") || event.dataTransfer.getData("text/plain");
      if ( !rawData ) return;

      let data;
      try {
        data = JSON.parse(rawData);
      } catch {
        return;
      }

      // Reorder between two Overview Favorite Slots
      if ( data?.vpccards?.action === "reorderOverviewSlot" ) {
        const fromIndex = Number(data.vpccards.fromIndex);
        if ( !Number.isNaN(fromIndex) && (fromIndex !== targetIndex) ) {
          await this.#swapOverviewSlots(fromIndex, targetIndex);
        }
        return;
      }

      // Drop owned Activity onto Overview slot
      if ( data?.type === "Activity" && data.uuid ) {
        const activity = await fromUuid(data.uuid);
        if ( !activity || (activity.actor !== this.actor) ) {
          ui.notifications.warn("Only items and activities owned by this character can be pinned to Overview slots.");
          return;
        }
        const relUuid = `${foundry.utils.buildRelativeUuid(activity.item, this.actor)}.Activity.${activity.id}`;
        await assignOverviewFavoriteSlot(this.actor, targetIndex, {
          uuid: relUuid,
          type: "activity",
          cachedName: `${activity.item.name}: ${activity.name}`,
          cachedImg: activity.img || activity.item.img || ""
        });
        return;
      }

      // Drop Item onto Overview slot (if from compendium/world, create on Actor first via super, or if owned, link directly!)
      if ( data?.type === "Item" && data.uuid ) {
        const item = await Item.implementation.fromDropData(data);
        if ( !item ) return;
        let ownedItem = item.parent === this.actor ? item : null;
        if ( !ownedItem ) {
          const created = await this._onDropCreateItems(event, [item]);
          ownedItem = created?.[0] ?? null;
        }
        if ( ownedItem ) {
          const relUuid = foundry.utils.buildRelativeUuid(ownedItem, this.actor);
          await assignOverviewFavoriteSlot(this.actor, targetIndex, {
            uuid: relUuid,
            type: "item",
            cachedName: ownedItem.name,
            cachedImg: ownedItem.img || ""
          });
        }
        return;
      }
    }

    /**
     * Swap two Overview Favorite Slots.
     * @param {number} idxA
     * @param {number} idxB
     */
    async #swapOverviewSlots(idxA, idxB) {
      const slots = Array.from({ length: OVERVIEW_SLOT_COUNT }, (_, i) => {
        const existing = this.actor.getFlag(MODULE_ID, "overviewFavorites")?.[i];
        return existing ? { ...existing } : null;
      });
      [slots[idxA], slots[idxB]] = [slots[idxB], slots[idxA]];
      await this.actor.setFlag(MODULE_ID, "overviewFavorites", slots);
    }

    /**
     * Persist partial updates to `flags.vpccards.config.overviewPortrait`.
     * @param {object} changes
     */
    async #updateOverviewPortraitFlag(changes) {
      const saved = foundry.utils.deepClone(this.actor.getFlag(MODULE_ID, "config") ?? {});
      saved.overviewPortrait = foundry.utils.mergeObject(
        saved.overviewPortrait ?? getDefaultCharacterConfig().overviewPortrait,
        changes,
        { inplace: false }
      );
      await this.actor.setFlag(MODULE_ID, "config", saved);
    }

    /* -------------------------------------------- */
    /*  Static Action Handlers                      */
    /* -------------------------------------------- */

    /** @this {CharacterAtelierSheet} */
    static #onOpenAtelierStudio() {
      if ( !this.canCustomizeAtelier ) return;
      const studio = new AtelierStudioDialog({ actor: this.actor, sheet: this });
      studio.render({ force: true });
    }

    /**
     * Execute native character advancement / level-up workflow (Section 3).
     * Handles Level 0 (add first class), single-class advancement, multiclass choice,
     * and `disableAdvancements` setting.
     * @this {CharacterAtelierSheet}
     */
    static async #onAtelierLevelUp(event) {
      if ( !this.isEditable ) return;
      const maxLevel = CONFIG.DND5E.maxLevel ?? 20;
      if ( (this.actor.system.details.level ?? 0) >= maxLevel ) {
        ui.notifications.warn(game.i18n.localize("VPCCARDS.Header.MaxLevelReached"));
        return;
      }

      const classes = Object.values(this.actor.classes ?? {})
        .sort((a, b) => b.system.levels - a.system.levels);

      // Level 0: Open native CompendiumBrowser to pick starting class
      if ( !classes.length ) {
        return this.#promptAddNewClass(event);
      }

      // Single class: Offer direct +1 level or multiclass option via compact dialog if Shift not held
      let targetClassId = classes[0].id;
      if ( classes.length > 1 || !event?.shiftKey ) {
        const buttons = classes.map(cls => ({
          action: cls.id,
          icon: "fa-solid fa-angles-up",
          label: `${cls.name} (${cls.system.levels} → ${cls.system.levels + 1})`,
          default: cls.id === classes[0].id
        }));
        buttons.push({
          action: "__multiclass__",
          icon: "fa-solid fa-plus",
          label: game.i18n.localize("DND5E.ClassAdd")
        });

        const choice = await foundry.applications.api.DialogV2.wait({
          window: {
            icon: "fa-solid fa-angles-up",
            title: game.i18n.localize("VPCCARDS.Header.LevelUpSelectClass")
          },
          content: `<p>${game.i18n.localize("VPCCARDS.Header.LevelUpSelectClass")}</p>`,
          buttons,
          rejectClose: false
        });
        if ( !choice ) return;
        if ( choice === "__multiclass__" ) return this.#promptAddNewClass(event);
        targetClassId = choice;
      }

      const cls = this.actor.items.get(targetClassId);
      if ( !cls ) return;

      if ( !game.settings.get("dnd5e", "disableAdvancements") ) {
        const AdvancementManager = dnd5e.applications.advancement.AdvancementManager;
        const manager = AdvancementManager.forLevelChange(this.actor, cls.id, 1);
        if ( manager.steps.length ) {
          return this._renderChild(manager);
        }
      }
      return cls.update({ "system.levels": cls.system.levels + 1 });
    }

    /**
     * Open native D&D5e CompendiumBrowser filtered to unowned classes.
     * @param {Event} event
     */
    async #promptAddNewClass(event) {
      const existingIdentifiers = new Set(Object.keys(this.actor.classes ?? {}));
      const filters = {
        locked: {
          types: new Set(["class"]),
          arbitrary: existingIdentifiers.size
            ? [{ o: "NOT", v: { k: "system.identifier", o: "in", v: existingIdentifiers } }]
            : []
        },
        initial: { additional: { properties: { sidekick: -1 } } }
      };
      const result = await dnd5e.applications.CompendiumBrowser.selectOne({ filters }, this._detachOptions());
      if ( result ) {
        const doc = await fromUuid(result);
        if ( doc ) {
          await this._onDropCreateItems(event, [
            new Item.implementation(game.items.fromCompendium(doc, { keepId: true }))
          ]);
        }
      }
    }

    /** @this {CharacterAtelierSheet} */
    static async #onCyclePortraitMode() {
      if ( !this.isEditable ) return;
      const config = this.getAtelierConfig();
      const modes = ["preferred", "portrait", "token"];
      if ( config.overviewPortrait?.customSrc ) modes.push("custom");
      const idx = modes.indexOf(config.overviewPortrait?.mode || "preferred");
      const next = modes[(idx + 1) % modes.length];
      await this.#updateOverviewPortraitFlag({ mode: next });
    }

    /** @this {CharacterAtelierSheet} */
    static async #onCyclePortraitFrame() {
      if ( !this.isEditable ) return;
      const config = this.getAtelierConfig();
      const frames = Object.keys(PORTRAIT_FRAMES);
      const idx = frames.indexOf(config.overviewPortrait?.frame || "gilded-arch");
      const next = frames[(idx + 1) % frames.length];
      await this.#updateOverviewPortraitFlag({ frame: next });
    }

    /** @this {CharacterAtelierSheet} */
    static #onTogglePortraitDrawer() {
      this._portraitDrawerOpen = !this._portraitDrawerOpen;
      const drawer = this.element.querySelector(".vpc-portrait-drawer");
      if ( drawer ) drawer.hidden = !this._portraitDrawerOpen;
    }

    /** @this {CharacterAtelierSheet} */
    static async #onTogglePortraitFit() {
      if ( !this.isEditable ) return;
      const config = this.getAtelierConfig();
      const nextFit = config.overviewPortrait?.fit === "contain" ? "cover" : "contain";
      await this.#updateOverviewPortraitFlag({ fit: nextFit });
    }

    /** @this {CharacterAtelierSheet} */
    static async #onBrowseOverviewArt() {
      if ( !this.isEditable ) return;
      const config = this.getAtelierConfig();
      const fp = new foundry.applications.apps.FilePicker.implementation({
        type: "imagevideo",
        current: config.overviewPortrait?.customSrc || this.actor.img || "",
        callback: async path => {
          await this.#updateOverviewPortraitFlag({ mode: "custom", customSrc: path });
        }
      });
      await fp.browse();
    }

    /** @this {CharacterAtelierSheet} */
    static async #onResetPortrait() {
      if ( !this.isEditable ) return;
      await this.#updateOverviewPortraitFlag(getDefaultCharacterConfig().overviewPortrait);
    }

    /**
     * Read the positive integer HP delta from the `.vpc-hp-delta-input` nearest to `target`.
     * Scoping to the button's own panel guarantees Sidebar vs. Overview inputs never collide.
     * @param {HTMLElement} target
     * @returns {number}
     * @protected
     */
    _readHpDeltaAmount(target) {
      const container = target?.closest?.(
        ".vpc-hp-delta-bar, .pvg-hp-ctl, .vpc-panel-vitality, .pvg-hp-panel"
      ) ?? this.element;
      const input = container?.querySelector?.(".vpc-hp-delta-input");
      const raw = input?.value !== undefined && input?.value !== "" ? Number(input.value) : this._hpDeltaAmount;
      const amount = Math.abs(Math.round(raw || 0));
      if ( amount > 0 ) this._hpDeltaAmount = amount;
      return amount;
    }

    /**
     * Apply damage via native `Actor5e#applyDamage` (automatically handles Temp HP, Concentration DC, Bloodied/Downed).
     * @this {CharacterAtelierSheet}
     */
    static async #onApplyDamage(event, target) {
      if ( !this.isEditable ) return;
      const amount = this._readHpDeltaAmount(target);
      if ( !amount ) return;
      await this.actor.applyDamage(amount);
    }

    /**
     * Apply healing via native `Actor5e#applyDamage` with `{ type: "healing" }`.
     * Note: `invertHealing` MUST remain enabled (default `true`) so `calculateDamage` negates the healing
     * amount into a negative `deltaHP`, causing `hp.value - deltaHP` to add HP clamped to `effectiveMax`.
     * @this {CharacterAtelierSheet}
     */
    static async #onApplyHeal(event, target) {
      if ( !this.isEditable ) return;
      const amount = this._readHpDeltaAmount(target);
      if ( !amount ) return;

      const hp = this.actor.system.attributes?.hp;
      if ( !hp ) return;
      const effectiveMax = hp.effectiveMax ?? hp.max ?? 0;
      if ( effectiveMax <= 0 ) {
        ui.notifications?.warn?.(game.i18n.localize("VPCCARDS.Overview.Vitality.ZeroMaxWarn"));
        return;
      }

      if ( typeof this.actor.applyDamage === "function" ) {
        await this.actor.applyDamage([{ value: amount, type: "healing" }], { ignore: true });
      } else {
        const nextHp = Math.clamp((hp.value ?? 0) + amount, 0, effectiveMax);
        await this.actor.update({ "system.attributes.hp.value": nextHp });
      }
    }

    /**
     * Apply Temporary HP via native `Actor5e#applyTempHP` (follows 5e non-stacking Temp HP rule).
     * @this {CharacterAtelierSheet}
     */
    static async #onApplyTempHP(event, target) {
      if ( !this.isEditable ) return;
      const amount = this._readHpDeltaAmount(target);
      if ( !amount ) return;
      if ( typeof this.actor.applyTempHP === "function" ) {
        await this.actor.applyTempHP(amount);
      } else {
        const curTemp = Number(this.actor.system.attributes?.hp?.temp) || 0;
        if ( amount > curTemp ) await this.actor.update({ "system.attributes.hp.temp": amount });
      }
    }

    /**
     * Step Overall Max HP Bonus (`system.attributes.hp.bonuses.overall`) up or down by `data-delta`.
     * @this {CharacterAtelierSheet}
     */
    static async #onStepMaxBonus(event, target) {
      if ( !this.isEditable ) return;
      const delta = Number(target.dataset.delta) || 0;
      if ( !delta ) return;
      const rawCur = this.actor.system._source.attributes?.hp?.bonuses?.overall ?? "";
      const curNum = Number(rawCur);
      const baseNum = Number.isFinite(curNum) ? curNum : 0;
      const nextNum = Math.max(0, baseNum + delta);
      const nextStr = nextNum > 0 ? String(nextNum) : "";

      const clone = this.actor.clone({ "system.attributes.hp.bonuses.overall": nextStr });
      const oldMax = this.actor.system.attributes.hp.effectiveMax ?? 0;
      const newMax = clone.system.attributes.hp.effectiveMax ?? 0;
      const maxDelta = newMax - oldMax;
      const curVal = this.actor.system.attributes.hp.value ?? 0;
      const nextVal = maxDelta > 0 ? curVal + maxDelta : Math.min(curVal, newMax);

      await this.actor.update({
        "system.attributes.hp.bonuses.overall": nextStr,
        "system.attributes.hp.value": Math.max(nextVal, 0)
      });
    }

    /**
     * Step Max HP Reduction (negative `system.attributes.hp.tempmax`) up or down by `data-delta`.
     * @this {CharacterAtelierSheet}
     */
    static async #onStepMaxReduction(event, target) {
      if ( !this.isEditable ) return;
      const delta = Number(target.dataset.delta) || 0;
      if ( !delta ) return;
      const curTempMax = Number(this.actor.system._source.attributes?.hp?.tempmax) || 0;
      const curReduction = curTempMax < 0 ? Math.abs(curTempMax) : 0;
      const nextReduction = Math.max(0, curReduction + delta);
      const nextTempMax = nextReduction > 0 ? -nextReduction : 0;
      const baseMax = this.actor.system.attributes.hp.max ?? 0;
      const nextEffectiveMax = Math.max(baseMax + nextTempMax, 0);
      const curVal = this.actor.system.attributes.hp.value ?? 0;

      await this.actor.update({
        "system.attributes.hp.tempmax": nextTempMax,
        "system.attributes.hp.value": Math.min(curVal, nextEffectiveMax)
      });
    }

    /**
     * Toggle the sheet's d20 roll mode ("normal" | "advantage" | "disadvantage") in the bottom Roll Tray.
     * @this {CharacterAtelierSheet}
     */
    static #onSetRollMode(event, target) {
      const mode = target.dataset.mode || "normal";
      this._rollMode = ["normal", "advantage", "disadvantage"].includes(mode) ? mode : "normal";
      for ( const btn of this.element.querySelectorAll('[data-action="atelierSetRollMode"]') ) {
        btn.setAttribute("aria-pressed", String(btn.dataset.mode === this._rollMode));
      }
    }

    /**
     * Spend and roll a Hit Die of a specific denomination via native `Actor5e#rollHitDie`.
     * @this {CharacterAtelierSheet}
     */
    static async #onRollHitDie(event, target) {
      if ( !this.isEditable ) return;
      const denomination = target.closest("[data-denomination]")?.dataset.denomination;
      if ( !denomination ) return;
      await this.actor.rollHitDie({ denomination, event });
    }

    /** @this {CharacterAtelierSheet} */
    static #onAssignSlot(event, target) {
      if ( !this.isEditable ) return;
      const slotIndex = Number(target.closest("[data-slot]")?.dataset.slot ?? 0);
      const picker = new FavoritePickerDialog({ actor: this.actor, slotIndex });
      this._renderChild(picker);
    }

    /**
     * Execute the native action for an occupied Overview Favorite Slot (`Item5e#use` or `Activity#use`).
     * @this {CharacterAtelierSheet}
     */
    static async #onUseSlot(event, target) {
      if ( !this.isEditable ) return;
      const slotIndex = Number(target.closest("[data-slot]")?.dataset.slot ?? 0);
      const entry = this.actor.getFlag(MODULE_ID, "overviewFavorites")?.[slotIndex];
      if ( !entry?.uuid ) return;

      const doc = await fromUuid(entry.uuid, { relative: this.actor });
      if ( !doc ) {
        this.render();
        return;
      }

      if ( doc instanceof dnd5e.documents.Item5e ) {
        if ( doc.type === "container" ) this._openDocumentSheet(doc);
        else await doc.use({ event }, { options: { sheet: this } });
      } else if ( typeof doc.use === "function" ) {
        await doc.use({ event }, { options: { sheet: this } });
      }
    }

    /** @this {CharacterAtelierSheet} */
    static async #onClearSlot(event, target) {
      if ( !this.isEditable ) return;
      const slotIndex = Number(target.closest("[data-slot]")?.dataset.slot ?? 0);
      await assignOverviewFavoriteSlot(this.actor, slotIndex, null);
    }

    /** @this {CharacterAtelierSheet} */
    static async #onMoveSlot(event, target) {
      if ( !this.isEditable ) return;
      const slotIndex = Number(target.closest("[data-slot]")?.dataset.slot ?? 0);
      const dir = Number(target.dataset.dir);
      const nextIndex = slotIndex + dir;
      if ( (nextIndex < 0) || (nextIndex >= OVERVIEW_SLOT_COUNT) ) return;
      await this.#swapOverviewSlots(slotIndex, nextIndex);
    }

    /** @this {CharacterAtelierSheet} */
    static async #onOpenSlotSheet(event, target) {
      const slotIndex = Number(target.closest("[data-slot]")?.dataset.slot ?? 0);
      const entry = this.actor.getFlag(MODULE_ID, "overviewFavorites")?.[slotIndex];
      if ( !entry?.uuid ) return;
      const doc = await fromUuid(entry.uuid, { relative: this.actor });
      const item = doc instanceof dnd5e.documents.Item5e ? doc : doc?.item;
      if ( item?.sheet ) this._openDocumentSheet(item);
    }

    /** @this {CharacterAtelierSheet} */
    static #onAddCondition() {
      if ( !this.isEditable ) return;
      const dialog = new ConditionPickerDialog({ actor: this.actor });
      this._renderChild(dialog);
    }
  }

  return CharacterAtelierSheet;
}
