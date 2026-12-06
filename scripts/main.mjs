import { assignOverviewFavoriteSlot } from "./apps/favorite-picker.mjs";
import { MODULE_ID, OVERVIEW_SLOT_COUNT, TEMPLATES } from "./constants.mjs";
import { registerAtelierSettings } from "./settings.mjs";
import { createCharacterAtelierSheetClass } from "./sheets/character-atelier-sheet.mjs";
import { createCharacterAtelierTheme2SheetClass } from "./sheets/character-atelier-theme2-sheet.mjs";

/**
 * Entry point for VPC Cards — Character Atelier.
 * Targets Foundry Virtual Tabletop V14 (`14.367`) and D&D5e `6.1.2`.
 */
Hooks.once("init", () => {
  if ( game.system.id !== "dnd5e" ) {
    console.warn(`${MODULE_ID} | Requires the dnd5e game system.`);
    return;
  }

  registerAtelierSettings();

  // Preload all module Handlebars templates (Sheet 1, CardTheme2, and Studio/Picker dialogs)
  foundry.applications.handlebars.loadTemplates(Object.values(TEMPLATES));

  // Build Sheet 1 (`CharacterAtelierSheet`) and CardTheme2 (`CharacterAtelierTheme2Sheet`)
  const CharacterAtelierSheet = createCharacterAtelierSheetClass();
  const CharacterAtelierTheme2Sheet = createCharacterAtelierTheme2SheetClass(CharacterAtelierSheet);
  const makeDefault = Boolean(game.settings.get(MODULE_ID, "makeDefaultSheet"));

  foundry.applications.apps.DocumentSheetConfig.registerSheet(
    foundry.documents.Actor,
    MODULE_ID,
    CharacterAtelierSheet,
    {
      types: ["character"],
      makeDefault,
      label: "VPCCARDS.SheetLabel"
    }
  );

  foundry.applications.apps.DocumentSheetConfig.registerSheet(
    foundry.documents.Actor,
    MODULE_ID,
    CharacterAtelierTheme2Sheet,
    {
      types: ["character"],
      makeDefault: false,
      label: "VPCCARDS.SheetLabelTheme2"
    }
  );

  // Expose public module API on game.modules.get("vpccards").api
  const mod = game.modules.get(MODULE_ID);
  if ( mod ) {
    mod.api = {
      CharacterAtelierSheet,
      CharacterAtelierTheme2Sheet,
      assignOverviewFavoriteSlot
    };
  }
});

/**
 * Apply sheet-level Roll Mode (`advantage` / `disadvantage`) selected in the Roll Tray
 * to native D&D5e 6.1.2 d20 rolls initiated from an Atelier / CardTheme2 sheet.
 */
Hooks.on("dnd5e.preRollV2", (config, dialog, message) => {
  const appEl = config?.event?.target?.closest?.(".application");
  if ( !appEl?.id ) return;
  const app = foundry.applications.instances.get(appEl.id);
  if ( !app?.isCharacterAtelierSheet ) return;

  if ( app._rollMode === "advantage" ) {
    config.advantage = true;
  } else if ( app._rollMode === "disadvantage" ) {
    config.disadvantage = true;
  }
});

/**
 * Feed live roll ChatMessages into open CardTheme2 bottom Roll Trays for the speaking Actor.
 */
Hooks.on("createChatMessage", message => {
  if ( !message?.rolls?.length ) return;
  const actorId = message.speaker?.actor;
  if ( !actorId ) return;

  for ( const app of foundry.applications.instances.values() ) {
    if ( app?.isCardTheme2Sheet && app.rendered && (app.actor?.id === actorId) ) {
      app.recordChatRoll(message);
    }
  }
});

/**
 * Add a non-intrusive "Pin to Overview Card" context menu option for Actor-owned items
 * when interacting with a Character Actor.
 */
Hooks.on("dnd5e.getItemContextOptions", (item, menuOptions) => {
  const actor = item?.actor;
  if ( !actor || (actor.type !== "character") || !actor.isOwner ) return;
  if ( ["class", "subclass", "race", "background"].includes(item.type) ) return;

  const relUuid = foundry.utils.buildRelativeUuid(item, actor);
  const existingSlots = actor.getFlag(MODULE_ID, "overviewFavorites") ?? [];
  const alreadyPinnedIdx = existingSlots.findIndex(s => s?.uuid === relUuid);

  menuOptions.push({
    label: alreadyPinnedIdx >= 0
      ? `${game.i18n.localize("VPCCARDS.Overview.Favorites.Clear")} (${alreadyPinnedIdx + 1})`
      : "VPCCARDS.Overview.Favorites.PinMenu",
    icon: "fa-solid fa-gem",
    group: "state",
    visible: () => item.isOwner,
    onClick: async () => {
      if ( alreadyPinnedIdx >= 0 ) {
        await assignOverviewFavoriteSlot(actor, alreadyPinnedIdx, null);
        return;
      }
      let targetIdx = 0;
      for ( let i = 0; i < OVERVIEW_SLOT_COUNT; i++ ) {
        if ( !existingSlots[i]?.uuid ) {
          targetIdx = i;
          break;
        }
        if ( i === (OVERVIEW_SLOT_COUNT - 1) ) targetIdx = OVERVIEW_SLOT_COUNT - 1;
      }
      await assignOverviewFavoriteSlot(actor, targetIdx, {
        uuid: relUuid,
        type: "item",
        cachedName: item.name,
        cachedImg: item.img || ""
      });
    }
  });
});
