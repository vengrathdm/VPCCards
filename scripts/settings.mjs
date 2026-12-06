import { LAYOUTS, MODULE_ID, THEMES } from "./constants.mjs";

/**
 * Register world and client settings for VPC Cards — Character Atelier.
 */
export function registerAtelierSettings() {
  const themeChoices = Object.fromEntries(
    Object.entries(THEMES).map(([id, def]) => [id, def.label])
  );
  const layoutChoices = Object.fromEntries(
    Object.entries(LAYOUTS).map(([id, def]) => [id, def.label])
  );

  game.settings.register(MODULE_ID, "defaultTheme", {
    name: "VPCCARDS.Settings.DefaultTheme.Name",
    hint: "VPCCARDS.Settings.DefaultTheme.Hint",
    scope: "world",
    config: true,
    type: String,
    choices: themeChoices,
    default: "gilded-grimoire",
    onChange: () => reRenderOpenAtelierSheets()
  });

  game.settings.register(MODULE_ID, "defaultLayout", {
    name: "VPCCARDS.Settings.DefaultLayout.Name",
    hint: "VPCCARDS.Settings.DefaultLayout.Hint",
    scope: "world",
    config: true,
    type: String,
    choices: layoutChoices,
    default: "classic-atelier",
    onChange: () => reRenderOpenAtelierSheets()
  });

  game.settings.register(MODULE_ID, "defaultTab", {
    name: "VPCCARDS.Settings.DefaultTab.Name",
    hint: "VPCCARDS.Settings.DefaultTab.Hint",
    scope: "client",
    config: true,
    type: String,
    choices: {
      overview: "VPCCARDS.Settings.DefaultTab.Overview",
      details: "VPCCARDS.Settings.DefaultTab.Details"
    },
    default: "overview"
  });

  game.settings.register(MODULE_ID, "makeDefaultSheet", {
    name: "VPCCARDS.Settings.MakeDefaultSheet.Name",
    hint: "VPCCARDS.Settings.MakeDefaultSheet.Hint",
    scope: "world",
    config: true,
    type: Boolean,
    default: false,
    requiresReload: true
  });

  game.settings.register(MODULE_ID, "allowPlayerCustomThemes", {
    name: "VPCCARDS.Settings.AllowPlayerCustomThemes.Name",
    hint: "VPCCARDS.Settings.AllowPlayerCustomThemes.Hint",
    scope: "world",
    config: true,
    type: Boolean,
    default: true,
    onChange: () => reRenderOpenAtelierSheets()
  });
}

/**
 * Re-render any currently open Character Atelier sheets when global visual defaults change.
 */
export function reRenderOpenAtelierSheets() {
  for ( const app of foundry.applications.instances.values() ) {
    if ( app?.classList?.contains?.("vpc-atelier-sheet") || app?.isCharacterAtelierSheet ) {
      app.render();
    }
  }
}
