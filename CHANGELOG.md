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
- **Atelier Customization Studio** with live Theme Preview, 6 independent visual themes, 4 independent layout presets, Compact/Expanded density modes, custom color overrides, custom background artwork, typography settings, panel visibility/order controls, and non-destructive reset.
