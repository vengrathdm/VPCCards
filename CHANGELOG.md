# Changelog

All notable changes to **VPC Cards — Character Atelier** will be documented in this file.

## [1.0.0] - 2026-12-06

### Added
- **Character Atelier Sheet (`CharacterAtelierSheet`)** for Foundry VTT V14 (`14.367`) and D&D5e `6.1.2`.
- **Dedicated Overview Dashboard Tab** (hiding the persistent character header and left sidebar while active):
  - Independently configurable Character Portrait with 8 decorative frames, aspect-preserving zoom, X/Y panning, fit modes, Portrait/Token/Custom artwork switching, and ornate SVG fallback.
  - Direct Hit Point Sanctum supporting Current HP, Damage/Heal delta bar, Effective Max HP, Temp HP, Overall Max HP Bonus (`bonuses.overall`), non-destructive Max HP Reduction (`tempmax`), Death Saves when downed, and per-denomination Hit Dice rolling/spending (including multiclass characters).
  - Combat & Saving Throws panel with Armor Class attribution, Initiative roll, Movement speeds, Proficiency, Inspiration, Concentration, and all 6 Saving Throws.
  - Five Quick Skill Roll buttons (Perception, Investigation, Insight, Stealth, Athletics) dynamically bound to the character's configured skill modifiers, abilities, and proficiencies.
  - Five Customizable Overview Relic Favorite Slots supporting drag-and-drop, interactive slot picker, reordering, replacement, removal, native Item/Spell/Feature/Activity execution, and graceful missing-item recovery.
- **Preserved 7 Standard D&D5e Tabs** (Details, Inventory, Features, Spells, Effects, Biography, Special Traits) plus conditional Bastion & Renown tabs:
  - Persistent Character Header enhanced with smart **Level Up** (`AdvancementManager`) respecting Milestone (`noxp`), XP, and Epic Boons progression.
  - Details tab enriched with Alignment quick-pill and Passive Senses strip.
  - Effects tab enriched with a native **Add Condition** picker alongside standard condition toggles and multi-level Exhaustion.
  - Biography tab enriched with optional non-invasive Chronicle Notes stored in module flags.
  - Special Traits tab upgraded with categorized Trait Reference cards, Global Bonuses vs. Calculated Stats separation, Defensive Properties, and Senses & Movement matrices.
- **CardTheme2 — Cameo Chronicle (`CharacterAtelierTheme2Sheet`)**:
  - Second selectable Character Sheet modeled on the Polter von Geist antique ivory & jet cameo design, plus `card-theme-2` palette, `cameo-parlour` layout, `cameo-oval` portrait frame, and `Old Standard TT` / `Spectral` typography options in Atelier Studio.
  - Top horizontal serif tab bar, 4 corner SVG scroll ornaments, oval cameo sidebar on standard tabs, asymmetric `260px + 1fr` beaded cameo Overview tab (pointed-shield AC + 6 horizontal saves + 5 quick skills + 5 glyph-prefixed favorites), and persistent bottom Roll Mode (`Normal` / `Advantage` / `Disadvantage` via `dnd5e.preRollV2`) + live 3-roll ticker tray.
- **Atelier Customization Studio** with live Theme Preview, 7 independent visual themes, 5 independent layout presets, Compact/Expanded density modes, custom color overrides, custom background artwork, typography settings, panel visibility/order controls, and non-destructive reset.

### Fixed
- **Vitality Heal Button (`#onApplyHeal`)**: Removed `{ invertHealing: false }` when calling `Actor5e#applyDamage([{ value: amount, type: "healing" }], { ignore: true })` so D&D5e `6.1.2` properly negates healing `deltaHP` and restores HP (clamped to `effectiveMax` while preserving Temp HP) instead of dealing damage; scoped `.vpc-hp-delta-input` lookup to the clicked panel with persisted default delta (`5`) and added dedicated **Temp HP** application (`Actor5e#applyTempHP`) across both sheets.
