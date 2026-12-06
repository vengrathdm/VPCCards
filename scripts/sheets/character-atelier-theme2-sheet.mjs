import {
  FONT_CHOICES,
  LAYOUTS,
  MODULE_ID,
  resolveCharacterConfig,
  TEMPLATES,
  THEMES
} from "../constants.mjs";

/**
 * Build the `CharacterAtelierTheme2Sheet` ("CardTheme2 — Cameo Chronicle") class
 * modeled directly on the aesthetics and layout of the Polter von Geist character card mockup,
 * while preserving 100% of Foundry VTT V14 and D&D5e 6.1.2 mechanics.
 *
 * @param {typeof CharacterAtelierSheet} CharacterAtelierSheet
 * @returns {typeof CharacterAtelierTheme2Sheet}
 */
export function createCharacterAtelierTheme2SheetClass(CharacterAtelierSheet) {
  class CharacterAtelierTheme2Sheet extends CharacterAtelierSheet {
    /** @override */
    static DEFAULT_OPTIONS = {
      classes: ["vpc-theme2-sheet"],
      position: {
        width: 980,
        height: 820
      }
    };

    /**
     * Assemble CardTheme2 PARTS in the exact Polter von Geist structural order:
     * 1. Corner Ornaments (`ornaments`)
     * 2. Top Horizontal Editorial Tabs (`tabs`)
     * 3. Compact Editorial Header (`header` — hidden on Overview)
     * 4. Cameo Sidebar (`sidebar` — hidden on Overview) + Tab Body (`overview` + 7 standard tabs + conditional tabs)
     * 5. Ability Scores (`abilityScores` — placed cleanly inside Details tab)
     * 6. Warnings Dialog (`warnings`)
     * 7. Bottom Roll Mode & Live Recent Rolls Tray (`tray`)
     */
    static PARTS = (() => {
      const parentParts = foundry.utils.deepClone(CharacterAtelierSheet.PARTS);
      const parts = {
        ornaments: {
          template: TEMPLATES.theme2Ornaments
        },
        tabs: {
          id: "tabs",
          classes: ["pvg-tabs-top"],
          template: TEMPLATES.theme2Tabs
        },
        header: {
          template: TEMPLATES.theme2Header
        },
        sidebar: {
          container: { classes: ["main-content"], id: "main" },
          template: TEMPLATES.theme2Sidebar,
          scrollable: [""]
        }
      };

      for ( const [key, part] of Object.entries(parentParts) ) {
        if ( ["header", "sidebar", "tabs"].includes(key) ) continue;
        if ( key === "overview" ) {
          parts.overview = {
            container: { classes: ["tab-body"], id: "tabs" },
            template: TEMPLATES.theme2Overview,
            scrollable: ["", ".pvg-ov-r"]
          };
          continue;
        }
        parts[key] = part;
      }

      parts.tray = {
        template: TEMPLATES.theme2Tray
      };

      return parts;
    })();

    /**
     * Marker flag identifying the CardTheme2 Cameo Chronicle sheet variant.
     * @type {boolean}
     */
    isCardTheme2Sheet = true;

    /**
     * Default CardTheme2 to the Polter von Geist "card-theme-2" palette, "cameo-parlour" layout,
     * and "Old Standard TT" + "Spectral" editorial serif typography unless overridden per-character.
     * @override
     */
    getAtelierConfig() {
      const rawSaved = this.actor?.getFlag(MODULE_ID, "config") ?? {};
      const resolved = resolveCharacterConfig(this.actor, this._previewConfig);

      if ( !rawSaved.theme && !this._previewConfig?.theme ) {
        resolved.effectiveTheme = "card-theme-2";
        resolved.themeDef = THEMES["card-theme-2"];
      }
      if ( !rawSaved.layout && !this._previewConfig?.layout ) {
        resolved.effectiveLayout = "cameo-parlour";
        resolved.layoutDef = LAYOUTS["cameo-parlour"];
      }
      if ( !rawSaved.typography?.headingFont && !this._previewConfig?.typography?.headingFont ) {
        resolved.typography.headingFont = "old-standard";
      }
      if ( !rawSaved.typography?.bodyFont && !this._previewConfig?.typography?.bodyFont ) {
        resolved.typography.bodyFont = "spectral";
      }
      return resolved;
    }

    /** @override */
    async _preparePartContext(partId, context, options) {
      context = await super._preparePartContext(partId, context, options);
      if ( partId === "sidebar" ) {
        return this._prepareTheme2SidebarContext(context, options);
      }
      if ( partId === "tray" ) {
        context.tray = {
          rollMode: this._rollMode || "normal",
          recentRolls: this._recentRolls.slice(0, 3)
        };
      }
      return context;
    }

    /**
     * Augment the Cameo Sidebar context with Passive Perception, primary slots/Hit Dice summary,
     * dual HP/TempHP bar percentages, and per-denomination Hit Dice spenders.
     * @param {object} context
     * @param {object} options
     * @returns {Promise<object>}
     */
    async _prepareTheme2SidebarContext(context, options) {
      const { attributes, skills, spells } = this.actor.system;
      const hp = attributes.hp ?? {};
      const effectiveMax = hp.effectiveMax ?? hp.max ?? 0;
      const hpValue = hp.value ?? 0;
      const tempPct = effectiveMax ? Math.clamp(((hp.temp ?? 0) / effectiveMax) * 100, 0, 100) : 0;

      // Determine third quick stat in Row 2: 1st-level / Pact slots if caster, otherwise Hit Dice
      let resourceValue = `${attributes.hd?.value ?? 0}/${attributes.hd?.max ?? 0}`;
      let resourceLabel = game.i18n.localize("DND5E.HitDice");
      if ( (spells?.pact?.max ?? 0) > 0 ) {
        resourceValue = `${spells.pact.value ?? 0}/${spells.pact.max}`;
        resourceLabel = game.i18n.localize("DND5E.PactMagic");
      } else if ( (spells?.spell1?.max ?? 0) > 0 ) {
        resourceValue = `${spells.spell1.value ?? 0}/${spells.spell1.max}`;
        resourceLabel = CONFIG.DND5E.spellLevels?.[1] ?? "1st-Level";
      }

      const hdMap = new Map();
      for ( const cls of attributes.hd?.classes ?? [] ) {
        const denom = cls.system.hd.denomination;
        const faces = Number(denom.slice(1)) || 0;
        const entry = hdMap.get(denom) ?? { denomination: denom, faces, available: 0, max: 0 };
        entry.available += cls.system.hd.value ?? 0;
        entry.max += cls.system.hd.max ?? cls.system.levels ?? 0;
        hdMap.set(denom, entry);
      }
      const hitDice = Array.from(hdMap.values()).sort((a, b) => b.faces - a.faces);
      if ( !hitDice.length ) {
        hitDice.push({ denomination: "d8", faces: 8, available: 0, max: 0 });
      }

      context.pvgSidebar = {
        hpValue,
        tempPct,
        hpDeltaAmount: this._hpDeltaAmount,
        isDown: (effectiveMax > 0) && (hpValue <= 0),
        passivePerception: skills?.prc?.passive ?? (10 + (skills?.prc?.total ?? 0)),
        passiveLabel: CONFIG.DND5E.skills?.prc?.label ?? "Perception",
        resourceValue,
        resourceLabel,
        hitDice
      };

      return context;
    }

    /** @override */
    _toggleDeathTray(open) {
      if ( !this.form?.querySelector?.(".death-tray") ) return;
      super._toggleDeathTray(open);
    }

    /** @override */
    async _onRender(context, options) {
      await super._onRender(context, options);
      if ( this.actor.limited || !this.element ) return;

      // Remove Sheet 1's optional sidebar extras since CardTheme2's Cameo Sidebar already integrates them natively
      this.element.querySelectorAll('[data-application-part="sidebar"] .vpc-sidebar-extra').forEach(el => el.remove());

      // Relocate native `abilityScores` cleanly into the top of the Details tab as Polter von Geist's 6-column `.ab` grid
      const abilityScoresPart = this.element.querySelector('[data-application-part="abilityScores"]');
      const detailsPart = this.element.querySelector('[data-application-part="details"]');
      if ( abilityScoresPart && detailsPart && (abilityScoresPart.parentElement !== detailsPart) ) {
        detailsPart.prepend(abilityScoresPart);
      }

      // Bind fallback guard on sidebar cameo image as well
      const sideImg = this.element.querySelector("img.pvg-cameo-img");
      if ( sideImg ) {
        sideImg.addEventListener("error", () => {
          if ( context.overview?.portrait?.fallbackSrc && (sideImg.src !== context.overview.portrait.fallbackSrc) ) {
            sideImg.src = context.overview.portrait.fallbackSrc;
          }
        }, { once: true });
      }

      // Keep font stacks synced if CardTheme2 defaults are active
      const cfg = this.getAtelierConfig();
      const hStack = FONT_CHOICES.heading[cfg.typography?.headingFont]?.stack ?? FONT_CHOICES.heading["old-standard"].stack;
      const bStack = FONT_CHOICES.body[cfg.typography?.bodyFont]?.stack ?? FONT_CHOICES.body.spectral.stack;
      this.element.style.setProperty("--vpc-font-heading", hStack);
      this.element.style.setProperty("--vpc-font-body", bStack);
    }

    /**
     * Record a newly created ChatMessage roll for this Actor into the bottom Roll Tray ticker.
     * @param {ChatMessage} message
     */
    recordChatRoll(message) {
      if ( !message?.rolls?.length ) return;
      const roll = message.rolls[0];
      const d20Term = roll.terms?.find?.(t => (t.faces === 20) && Array.isArray(t.results));
      const activeDie = d20Term?.results?.find?.(r => r.active !== false) ?? d20Term?.results?.[0];
      let cssClass = "";
      if ( activeDie ) {
        const critThreshold = roll.options?.criticalSuccess ?? 20;
        const fumbleThreshold = roll.options?.criticalFailure ?? 1;
        if ( activeDie.result >= critThreshold ) cssClass = "crit";
        else if ( activeDie.result <= fumbleThreshold ) cssClass = "fumble";
      }

      const rawFlavor = (message.flavor || message.title || "").replace(/<[^>]*>/g, "").trim();
      const label = rawFlavor || this.actor.name;
      const dieResults = d20Term?.results?.map?.(r => r.result).join(" · ");
      const detail = dieResults ? `d20 (${dieResults}) → ${roll.formula}` : roll.formula;

      this._recentRolls.unshift({
        total: roll.total,
        label,
        detail,
        cssClass
      });
      if ( this._recentRolls.length > 3 ) this._recentRolls.length = 3;

      if ( this.rendered ) {
        this.render({ parts: ["tray"] });
      }
    }
  }

  return CharacterAtelierTheme2Sheet;
}
