# VPC Cards — Character Atelier

**VPC Cards — Character Atelier** (`vpccards`) is a decorative, interactive, and customizable Player Character sheet and Overview Card module for **Foundry Virtual Tabletop V14** (`14.367+`) and **D&D5e `6.1.2`**.

Built directly atop D&D5e 6.1.2's `ApplicationV2` `CharacterActorSheet`, it preserves **100% of native D&D5e mechanics, rolls, activities, item management, advancement, rests, permissions, and custom elements** while adding a dedicated **Overview Dashboard** and a live **Theme & Layout Studio**.

---

## Key Features

### 1. Dedicated Overview Card Dashboard (New First Tab)
- **Clean Card View**: Hides the standard persistent character header and left sidebar when on the **Overview** tab, giving players a focused adventurer card while keeping the persistent header and sidebar intact across all 7+ standard tabs (`Details`, `Inventory`, `Features`, `Spells`, `Effects`, `Biography`, `Special Traits`, plus conditional `Bastion` and `Renown` tabs).
- **Independently Configurable Portrait**: Choose between Sheet Default, Character Art, Token Art, or Custom Card Art with **8 decorative frames** (*Gilded Cathedral Arch*, *Arcana Tarot Border*, *Celestial Circle*, *Gothic Reliquary Shield*, *Botanical Filigree*, *Faceted Octagon*, *Clean Bevel*, *Frameless Bleed*), aspect-preserving zoom, X/Y panning, cover/contain toggle, and an ornate SVG fallback.
- **Direct Vitality & Hit Dice Sanctum**:
  - Current HP (supports delta entry like `-7` or `+5`) + dedicated **Damage / Heal** applicator powered by native `Actor5e#applyDamage` (automatically handling Temp HP, Concentration checks, Bloodied, and Downed states).
  - Effective Max HP, Base Max HP, Temporary HP, **Overall Max HP Bonus** (`system.attributes.hp.bonuses.overall`), and non-destructive **Max HP Reduction** (negative `system.attributes.hp.tempmax` — never clobbers class Hit Point advancements).
  - **Hit Dice by Denomination** (`d6`, `d8`, `d10`, `d12`) supporting single-class and multiclass characters with one-click native `Actor5e#rollHitDie` spending and healing.
  - Inline **Death Saving Throws** strip automatically surfaced when at `0 HP`.
- **Combat Medallions & All Six Saving Throws**: Armor Class (with native property attribution tooltip), rollable Initiative, Movement Speeds, Proficiency Bonus, Inspiration toggle, Concentration save, and all 6 Saving Throws with native `rollSavingThrow` dialogs and keybinding support (`Shift` / `Alt` / `Ctrl`).
- **Five Signature Quick Skill Buttons**: Dedicated tactile roll plaques for **Perception**, **Investigation**, **Insight**, **Stealth**, and **Athletics**, dynamically reflecting custom governing abilities, proficiency/expertise, passive scores, and bonuses.
- **Five Customizable Relic Favorite Slots**:
  - Pin any Actor-owned **Inventory Item, Spell, Class/Subclass/Species/Background Feature, Feat, or Activity** via drag-and-drop, the `+` **Relic Slot Picker**, or right-clicking any item and choosing **Pin to Overview Card**.
  - Click to execute native `Item5e#use` / `Activity#use` workflows; reorder via drag-and-drop or arrow tools; replace or clear slots; gracefully recover if a referenced item is later deleted.

### 2. Preserved & Enriched Standard Tabs
- **Persistent Character Header**: Character name, total level, multiclass & subclass breakdown, Inspiration, Short/Long Rests, XP bar (hidden automatically in Milestone `noxp` worlds), and a smart **Level Up** button (`AdvancementManager`) supporting Level 0 class selection, single-class advancement, and multiclass progression.
- **Details**: Retains native Ability Scores, Saving Throws, Skills, Tools, Proficiencies, Creature Type, Species, and Background, plus an **Alignment** quick-pill and **Passive Checks** summary strip.
- **Inventory, Features & Spells**: Preserves native `<dnd5e-inventory>`, `<item-list-controls>`, Encumbrance, Containers, Currency Manager, Attunement, Class/Subclass progression, Spell Slots, Pact Magic, and Preparation.
- **Effects**: Preserves `<dnd5e-effects>` and all 15 standard conditions (including multi-level **Exhaustion**) plus a dedicated **Add Condition** picker button.
- **Biography**: Preserves all 9 characteristics, Ideals/Bonds/Flaws/Personality Traits, Appearance, and ProseMirror Backstory, plus optional **Chronicle & Campaign Notes** stored safely in module flags.
- **Special Traits**: Combines 100% of native `characterFlags` and global bonus formulas with organized **Trait Category cards**, **Defensive Properties**, **Senses & Movement matrices**, and a **Calculated Modifiers** reference strip.

### 3. Atelier Customization Studio (Themes ≠ Layouts)
Open the **palette icon** in the sheet header or Overview banner to customize per-character presentation with **live preview**:
- **6 Visual Themes**: *Gilded Grimoire*, *Gothic Reliquary*, *Astral Arcanum*, *Sylvan Verdance*, *Infernal Brass*, and *Ivory Minimalist*.
- **4 Independent Layouts**: *Classic Atelier*, *Tactical Command*, *Grand Tarot Showcase*, and *Wide Horizon* — plus *Compact*, *Balanced*, and *Expanded* density modes.
- **Custom Colors, Custom Background Art, Typography & Panel Ordering**: Override palette swatches, set custom backdrop artwork & opacity, choose display/body fonts & scale, and show/hide/resize/reorder Overview panels.
- **Zero Mechanical Footprint**: All visual settings live under `actor.flags.vpccards` and world/client settings. Disabling the module leaves 100% of character mechanics untouched.

---

## Installation

### Via Foundry VTT Manifest URL (GitHub Releases)
1. In Foundry VTT V14 Setup, open **Add-on Modules** → **Install Module**.
2. Paste the Manifest URL into the bottom field:
   ```text
   https://github.com/vengrathdm/VPCCards/releases/latest/download/module.json
   ```
3. Click **Install**, then enable **VPC Cards — Character Atelier** inside your D&D5e `6.1.2` world (**Settings** → **Manage Modules**).

### Local Development / Direct Clone
Clone or symlink this repository into `<Foundry User Data>/Data/modules/vpccards`.

---

## Selecting the Sheet
1. Open any Player Character (`character`) sheet.
2. Click the window header controls (`Configure Sheet` / gear menu) and choose **Character Atelier (VPC Cards)** as the Current Sheet (or enable **Set Character Atelier as Default PC Sheet** in Module Settings).

---

## Publishing a GitHub Release
This repository includes `.github/workflows/release.yml`. Pushing a semantic version tag (for example `v1.0.0`) automatically validates all JSON/ESM files, stamps `module.json`, packages `module.zip`, and publishes both assets to GitHub Releases.

## Architecture & Source Audit
See [docs/TRACEABILITY_MATRIX.md](docs/TRACEABILITY_MATRIX.md) for the complete D&D5e `6.1.2` source-to-feature traceability matrix.
