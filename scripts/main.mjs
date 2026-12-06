import { assignOverviewFavoriteSlot } from "./apps/favorite-picker.mjs";
import { MODULE_ID, OVERVIEW_SLOT_COUNT, TEMPLATES } from "./constants.mjs";
import { registerAtelierSettings } from "./settings.mjs";
import { createCharacterAtelierSheetClass } from "./sheets/character-atelier-sheet.mjs";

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

  // Preload module Handlebars templates
  foundry.applications.handlebars.loadTemplates(Object.values(TEMPLATES));

  // Create and register the Character Atelier sheet subclass
  const CharacterAtelierSheet = createCharacterAtelierSheetClass();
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

  // Expose public module API on game.modules.get("vpccards").api
  const mod = game.modules.get(MODULE_ID);
  if ( mod ) {
    mod.api = {
      CharacterAtelierSheet,
      assignOverviewFavoriteSlot
    };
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
