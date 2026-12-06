# Complete Player Character Sheet Documentation

**Project:** Character Atelier\
**Target platform:** Foundry Virtual Tabletop V14\
**Target game system:** D&D5e 6.1.2\
**Document type:** Functional and UI requirements specification\
**Status:** Baseline requirements --- pending source-code audit

## 1. Purpose and scope

This document defines the functional requirements for a redesigned D&D5e
Player Character sheet. It is intended to serve as a requirements
reference for an AI or developer implementing a Foundry VTT module.

The module must preserve the functionality of the original D&D5e Player
Character sheet while introducing extensive visual customization,
alternative layouts, a new Overview tab, and additional convenience
features.

The central requirement is:

> Preserve all native functionality. Do not remove, silently disable, or
> replace a native interaction with a non-functional visual imitation.
> New functionality must not compromise existing character data or
> system behavior.

This document is a functional specification, not a claim that every
internal handler, optional rule, or third-party integration has already
been exhaustively audited. Before implementation, the developer must
inspect the exact D&D5e 6.1.2 source code and produce a
source-to-feature traceability matrix.

## 2. Overall sheet architecture

The redesigned sheet has three major interface regions:

1.  A persistent character header.
2.  A persistent left sidebar.
3.  A main content area containing eight tabs.

The seven existing tabs are retained, and a new Overview tab is inserted
before Details.

The eight tabs are:

1.  Overview
2.  Details
3.  Inventory
4.  Features
5.  Spells
6.  Effects
7.  Biography
8.  Special Traits

The Overview tab is a special dashboard: it must not display the
standard persistent header or left sidebar. The other seven tabs retain
the persistent header and sidebar unless the user-facing design
specification later establishes a different behavior.

## 3. Persistent character header

The header is displayed on the standard character sheet tabs.

  -----------------------------------------------------------------------
  Element                             Required functionality
  ----------------------------------- -----------------------------------
  Character name                      Display and edit the character
                                      name, subject to permissions

  Character level                     Display total character level

  Class information                   Display class and multiclass
                                      information

  XP bar                              Display current experience and
                                      progress toward the next level when
                                      XP advancement is used

  Short Rest                          Execute the native short-rest
                                      workflow

  Long Rest                           Execute the native long-rest
                                      workflow

  Level Up                            Open the native character
                                      advancement workflow when
                                      applicable
  -----------------------------------------------------------------------

The implementation must also account for advancement configuration,
milestone advancement, XP thresholds, multiclass progression, and
subclass information. The Level Up control must not imply that XP-based
advancement is enabled when the world uses a different advancement
method.

## 4. Persistent left sidebar

The sidebar remains visible on the standard tabs.

  -----------------------------------------------------------------------
  Element                             Required functionality
  ----------------------------------- -----------------------------------
  Character portrait                  Display character artwork

  Token                               Display or switch to token artwork
                                      where supported

  Armor Class                         Display current calculated AC and
                                      relevant breakdown

  Initiative                          Display initiative modifier and
                                      support native rolling

  Movement speed                      Display relevant movement types

  Proficiency bonus                   Display current proficiency bonus

  Hit Points                          Display current HP and maximum HP

  Temporary HP                        Display and manage temporary HP

  Hit Dice                            Display available Hit Dice by
                                      denomination

  Favorites                           Display configurable favorite
                                      actions, items, spells, or features
  -----------------------------------------------------------------------

The sidebar should also accommodate death saving throws, passive
statistics, and other useful combat information as optional configurable
elements. The exact set of always-visible elements may be refined during
visual design.

## 5. Overview tab --- new module functionality

The Overview tab is a new first tab. It is a dedicated quick-access
dashboard and must not display the persistent character header or left
sidebar.

Its purpose is to provide immediate access to frequently used character
information and actions.

### 5.1 Character portrait

Display a large character portrait, independently configurable from the
persistent sidebar portrait.

Requirements:

-   Use the character's configured artwork.
-   Support portrait resizing and positioning.
-   Preserve image aspect ratio.
-   Support different portrait frame styles.
-   Provide a fallback when no portrait exists.
-   Allow portrait/token switching where appropriate.

### 5.2 Hit Point management

The Overview must provide direct access to HP management.

  Element                Function
  ---------------------- ---------------------------------------
  Current HP             View and modify current HP
  Maximum HP             Display maximum HP
  Temporary HP           View and modify temporary HP
  Maximum HP bonus       View and modify maximum HP bonuses
  Maximum HP reduction   View and modify maximum HP reductions
  Hit Dice               View and spend available Hit Dice

HP controls must update the actual Actor data and respect native D&D5e
calculations and workflows.

Maximum HP adjustments require particular care. The implementation must
distinguish between underlying maximum HP, bonuses, and reductions
rather than overwriting derived values. It must audit the exact 6.1.2
data model and APIs before implementing these controls.

Hit Dice must display available dice by denomination, including
multiclass characters.

### 5.3 Combat statistics and saving throws

Display Armor Class and all six saving throws. Each saving throw must be
a functional roll control and support the native roll configuration.

### 5.4 Quick skill rolls

Provide five dedicated skill buttons:

  Skill           Governing ability
  --------------- -------------------
  Perception      Wisdom
  Investigation   Intelligence
  Insight         Wisdom
  Stealth         Dexterity
  Athletics       Strength

Each button must display the character's actual calculated modifier and
invoke the native skill roll workflow. Preserve proficiency, expertise,
advantage, disadvantage, bonuses, and applicable roll configuration.

The skill buttons must resolve the character's actual skill data rather
than hardcoding a displayed modifier or assuming that the standard skill
configuration has not been customized.

### 5.5 Five customizable favorite slots

Provide exactly five favorite slots in the initial Overview
specification.

Each slot can reference an existing:

-   Inventory item.
-   Spell.
-   Class feature.
-   Feat.
-   Species or racial feature.
-   Other supported feature or activity.

Expected functionality:

-   Assign an existing item or feature.
-   Replace an assigned favorite.
-   Remove an assigned favorite.
-   Reorder favorites.
-   Display the appropriate icon and name.
-   Execute the relevant native action when clicked.
-   Handle deleted, unavailable, or unsupported source items gracefully.

Favorites must reference existing Actor-owned items or supported
activities. They must not create duplicate embedded items or duplicate
character data. The implementation must define stable references and
handle renamed, deleted, or replaced documents safely.

## 6. Details tab

The Details tab contains core statistics, proficiencies, and fundamental
identity information.

### 6.1 Ability scores

Display all six standard abilities:

  Ability        Abbreviation
  -------------- --------------
  Strength       STR
  Dexterity      DEX
  Constitution   CON
  Intelligence   INT
  Wisdom         WIS
  Charisma       CHA

For each ability, preserve:

-   Ability score.
-   Ability modifier.
-   Ability check roll.
-   Relevant bonuses and penalties.
-   Proficiency-related interactions where applicable.
-   Advantage and disadvantage support.
-   Roll dialog and chat output.

### 6.2 Saving throws

Display all six saving throws, their calculated modifiers, and
proficiency status.

Each saving throw must be clickable and invoke the original D&D5e saving
throw workflow. The interface must distinguish proficient saves from
non-proficient saves and accommodate bonuses or other applicable
modifiers.

### 6.3 Skills

Display all 18 standard D&D5e skills:

  Skill             Governing ability
  ----------------- -------------------
  Acrobatics        Dexterity
  Animal Handling   Wisdom
  Arcana            Intelligence
  Athletics         Strength
  Deception         Charisma
  History           Intelligence
  Insight           Wisdom
  Intimidation      Charisma
  Investigation     Intelligence
  Medicine          Wisdom
  Nature            Intelligence
  Perception        Wisdom
  Performance       Charisma
  Persuasion        Charisma
  Religion          Intelligence
  Sleight of Hand   Dexterity
  Stealth           Dexterity
  Survival          Wisdom

Each skill should show its modifier and proficiency state. Preserve
expertise, bonuses, penalties, custom skill configurations, and native
roll workflows.

### 6.4 Character identity

Include the following fields:

  Field            Requirement
  ---------------- -----------------------------------
  Creature Type    Humanoid by default, configurable
  Race / Species   Character race or species
  Background       Character background
  Alignment        Character alignment

The interface must not assume that every character is humanoid or
belongs to a predefined race.

### 6.5 Additional proficiencies and statistics

The functional inventory must also cover:

-   Armor proficiencies.
-   Weapon proficiencies.
-   Tool proficiencies.
-   Languages.
-   Passive Perception.
-   Passive Investigation.
-   Passive Insight.
-   Other passive checks when configured.
-   Custom ability and skill configurations.

## 7. Inventory tab

The Inventory tab manages all character-owned equipment and currency. It
must preserve the native item-management workflow.

### 7.1 Encumbrance

Display an encumbrance indicator or bar. Calculations must respect:

-   Character Strength.
-   Size modifier.
-   Encumbrance multiplier.
-   Applicable system configuration.
-   Carried item weights.
-   Item quantities.
-   Weightless or specially configured items.

Display current carried weight and relevant thresholds. Use the system's
calculated values and configuration rather than implementing a competing
encumbrance formula.

### 7.2 Containers

Display container information and support container management,
including:

-   Create and edit containers.
-   Move items into and out of containers.
-   Display container capacity.
-   Display contained item weight.
-   Support nested containers where supported by the system.
-   Manage container-specific weight reduction or capacity modifiers.

### 7.3 Currency

Display and allow modification of character currency.

  Currency   Abbreviation
  ---------- --------------
  Copper     CP
  Silver     SP
  Electrum   EP
  Gold       GP
  Platinum   PP

Currency must retain native editing, conversion, and management behavior
where supported by the system.

### 7.4 Inventory search

Provide a functional search field capable of filtering inventory
entries. Search should support item names and relevant item information.
Filtering must not alter underlying data.

### 7.5 Attunement tracker

Display attunement usage against the character's applicable limit.
Preserve:

-   Attunement state.
-   Attunement requirements.
-   Attunement restrictions.
-   Attunement changes.
-   Applicable item effects.

### 7.6 Inventory item categories

Display inventory items in appropriate categories and accommodate all
item types supported by the system, rather than hardcoding only weapons
and armor.

Examples include:

-   Weapons.
-   Equipment.
-   Armor.
-   Consumables.
-   Tools.
-   Containers.
-   Loot.
-   Treasure.
-   Ammunition.
-   Other custom item types.

The exact categories and grouping behavior must be derived from the
target system version and remain extensible.

### 7.7 Individual item functionality

Every item entry must retain the functionality supported by its type,
including:

-   Open or edit item.
-   Delete item.
-   Equip or unequip.
-   Attune or unattune.
-   Identify or unidentify.
-   Change quantity.
-   Change uses.
-   View item description.
-   View properties.
-   View weight and price.
-   Use item.
-   Execute supported activities.
-   Display item effects.
-   Drag and drop.
-   Context menus.
-   Favorite assignment.

### 7.8 Create new inventory item

Provide a functional Add Item button. It must open the appropriate
native item creation workflow and support available item types.
Compendium drag-and-drop must remain functional.

## 8. Features tab

The Features tab displays character abilities, class features, feats,
and other special capabilities.

### 8.1 Class management

Display all character classes and support:

-   Adding a class.
-   Multiclass characters.
-   Class level information.
-   Subclass information.
-   Class progression.
-   Class resources.
-   Class features.
-   Class-specific advancement.
-   Class-related spellcasting information.

Adding a class must use native D&D5e progression and advancement
mechanisms.

### 8.2 Features search

Provide a search field for filtering features. Searching must not
destroy or modify feature data.

### 8.3 Feature list

Display the character's features in appropriate categories. Accommodate:

-   Class features.
-   Subclass features.
-   Species or racial traits.
-   Feats.
-   Background features.
-   Other granted features.
-   Custom features.

### 8.4 Feature interactions

Each feature must preserve its available functionality. Depending on the
feature, this includes:

-   Open or edit.
-   View description.
-   Activate.
-   Roll.
-   Consume resources.
-   Track limited uses.
-   Execute activities.
-   Apply effects.
-   Display prerequisites.
-   Display advancement information.
-   Drag and drop.
-   Favorite assignment.

### 8.5 Add Feature

Provide an Add Feature button that opens the native creation workflow.
Support adding features from available compendiums where appropriate.

## 9. Spells tab

The Spells tab manages the character's complete spellcasting
capabilities. It must work for single-class spellcasters, multiclass
spellcasters, half-casters, third-casters, and characters with multiple
spellcasting abilities.

### 9.1 Spell search

Provide a search bar to filter spells by name and other useful spell
metadata.

### 9.2 Spell organization

Organize spells according to spell level and available categories:

-   Cantrips.
-   1st-level spells.
-   2nd-level spells.
-   3rd-level spells.
-   4th-level spells.
-   5th-level spells.
-   6th-level spells.
-   7th-level spells.
-   8th-level spells.
-   9th-level spells.

### 9.3 Spellcasting information

Display relevant spellcasting statistics:

-   Spellcasting ability.
-   Spell attack modifier.
-   Spell save DC.
-   Spellcasting class.
-   Available spell slots.
-   Pact Magic slots.
-   Other supported spellcasting resources.

### 9.4 Spell management

Preserve:

-   Prepared or unprepared state.
-   Known spells.
-   Spellbook management.
-   Spell preparation.
-   Spell slot consumption.
-   Slot restoration.
-   Pact Magic behavior.
-   Ritual casting.
-   Concentration.
-   Spell components.
-   Spell range.
-   Spell duration.
-   Spell targeting.
-   Spell descriptions.
-   Spell activities.

### 9.5 Spell interactions

Every spell must preserve its supported native workflows, including:

-   Cast spell.
-   Configure casting.
-   Select spell slot.
-   Upcast where supported.
-   Consume resources.
-   Apply effects.
-   Execute attack rolls.
-   Execute saving throws.
-   Apply damage and healing.
-   Manage concentration.
-   Generate chat cards.
-   Open or edit spell.
-   Drag and drop.
-   Favorite assignment.

### 9.6 Add Spell

Provide an Add Spell button that opens the native spell creation
workflow. Compendium spell import and drag-and-drop must remain
functional.

## 10. Effects tab

The Effects tab manages active effects and character conditions. It must
support native D&D5e effects and effects introduced by compatible
modules.

### 10.1 Effects search

Provide a search field for filtering active effects.

### 10.2 Effect organization

Organize effects into appropriate categories, with visual
differentiation between active, inactive, and expired effects where
applicable.

Each effect should display useful information, such as:

-   Name.
-   Source.
-   Description.
-   Duration.
-   Remaining time, if applicable.
-   Active or inactive state.
-   Applicable status information.

### 10.3 Effect management

Preserve:

-   Create effect.
-   Edit effect.
-   Delete effect.
-   Enable or disable effect.
-   Effect duration.
-   Effect expiration.
-   Effect origin or source.
-   Effect changes.
-   Effect statuses.
-   Effect transfer where supported.
-   Effect application from items and spells.

### 10.4 Conditions

Provide quick controls for standard D&D5e conditions:

  Condition       Required behavior
  --------------- ---------------------
  Blinded         Toggle
  Charmed         Toggle
  Deafened        Toggle
  Exhaustion      Multi-level control
  Frightened      Toggle
  Grappled        Toggle
  Incapacitated   Toggle
  Invisible       Toggle
  Paralyzed       Toggle
  Petrified       Toggle
  Poisoned        Toggle
  Prone           Toggle
  Restrained      Toggle
  Stunned         Toggle
  Unconscious     Toggle

Exhaustion is a special case. It must support its level-based behavior
rather than being represented as a simple on/off condition.

The system must preserve condition-related effects and their underlying
mechanics.

### 10.5 Add Condition

Provide an Add Condition button. Use native status/effect mechanisms
where possible, rather than introducing a separate condition system that
conflicts with D&D5e.

## 11. Biography tab

The Biography tab contains the character's personal and narrative
information. All fields must remain editable and persistent, subject to
permissions.

### 11.1 Character details

Include:

-   Alignment.
-   Eyes.
-   Height.
-   Faith.
-   Hair.
-   Weight.
-   Gender.
-   Skin.
-   Age.

### 11.2 Personality and roleplaying information

Include:

-   Ideals.
-   Personality Traits.
-   Bonds.
-   Flaws.

### 11.3 Appearance and background

Include:

-   Appearance.
-   Biography or backstory.
-   Additional narrative information.
-   Notes, where supported.

Preserve rich-text formatting and native biography editing capabilities.
Custom additional biography fields may be introduced as an optional
extension, but must not overwrite native character fields.

## 12. Special Traits tab

The Special Traits tab presents character traits, derived bonuses, and
special mechanical properties. It acts as an organized reference for
less frequently accessed mechanical information.

### 12.1 Trait categories

Include:

-   Class traits.
-   Subclass traits.
-   Species or racial traits.
-   Feats.
-   Background traits.
-   Other granted traits.
-   Custom traits.

### 12.2 Global bonuses

Display relevant global bonuses and modifiers, potentially including:

-   Ability bonuses.
-   Saving throw bonuses.
-   Skill bonuses.
-   Attack bonuses.
-   Damage bonuses.
-   Initiative bonuses.
-   AC bonuses.
-   Spellcasting bonuses.
-   Movement bonuses.
-   Resource bonuses.

The interface must distinguish actual calculated values from descriptive
or informational text. Avoid double-counting bonuses already included in
derived statistics.

### 12.3 Defensive properties

Display:

-   Damage resistances.
-   Damage immunities.
-   Damage vulnerabilities.
-   Condition immunities.
-   Other defensive properties.

### 12.4 Senses and movement

Display relevant senses:

-   Darkvision.
-   Blindsight.
-   Tremorsense.
-   Truesight.
-   Other supported senses.

Display relevant movement types:

-   Walking.
-   Flying.
-   Swimming.
-   Climbing.
-   Burrowing.

All values must reflect actual character data and applicable effects.

## 13. Native functionality that must be preserved globally

This section applies across every tab and every theme. A visually
impressive sheet is not a successful implementation if its buttons,
rolls, item interactions, or data updates stop working.

### 13.1 Dice and roll workflows

Preserve all applicable native roll types:

  Roll type               Required behavior
  ----------------------- -------------------
  Ability checks          Native roll
  Saving throws           Native roll
  Skill checks            Native roll
  Initiative              Native roll
  Weapon attacks          Native roll
  Spell attacks           Native roll
  Damage rolls            Native roll
  Healing rolls           Native roll
  Death saves             Native roll
  Tool checks             Native roll
  Other supported rolls   Native roll

Preserve roll configuration, advantage and disadvantage, bonuses,
modifiers, dialog workflows, and chat message generation.

### 13.2 Character management

Preserve:

-   Character editing.
-   Character advancement.
-   Level-up workflow.
-   Multiclass progression.
-   Rest mechanics.
-   Resource recovery.
-   Hit Dice recovery.
-   HP management.
-   Death saving throws.
-   Token and portrait management.
-   Character ownership and permissions.

### 13.3 Item and activity management

Preserve:

-   Embedded item creation.
-   Embedded item editing.
-   Item deletion.
-   Item transfer where supported.
-   Item activities.
-   Item effects.
-   Item uses.
-   Item quantities.
-   Item properties.
-   Drag and drop.
-   Compendium integration.

### 13.4 Chat integration

All applicable native interactions must continue to produce their normal
chat outputs, including:

-   Attack cards.
-   Damage cards.
-   Spell cards.
-   Healing cards.
-   Ability checks.
-   Saving throws.
-   Skill checks.
-   Feature activity cards.
-   Other supported activity outputs.

### 13.5 Rest and resource management

Rest mechanics must remain native. The module must not implement an
independent rest system.

Short and long rests must preserve normal resource recovery, hit point
recovery, Hit Dice behavior, rest dialogs, and relevant system-specific
rules.

### 13.6 Compatibility with optional rules

The character sheet must not assume every world uses identical rules.
Account for:

-   2014 and 2024 character configurations.
-   Optional advancement rules.
-   Multiclassing.
-   Custom skills.
-   Custom conditions.
-   Custom damage types.
-   Custom movement types.
-   Custom resources.
-   Custom creature types.
-   Optional class and species features.
-   System-provided activities.

The interface must adapt to actual Actor data and system configuration.

## 14. Additional module functionality

These are new capabilities that Character Atelier may introduce without
compromising the native sheet.

  Feature                Description
  ---------------------- -------------------------------------------------
  Overview dashboard     New first tab
  Five favorites         Customizable quick-access slots
  Custom themes          Multiple independent visual designs
  Custom layouts         Different arrangements of character information
  Theme preview          Preview before applying
  Per-character themes   Different designs for different characters
  Global default         Default design for new characters
  Custom colors          Accent, background, border, and text colors
  Custom backgrounds     User-provided background artwork
  Typography settings    Font family, size, and weight
  Panel customization    Show, hide, resize, and rearrange panels
  Compact mode           Reduce visual footprint
  Expanded mode          Show more information simultaneously
  Responsive layout      Adapt to different sheet sizes
  Reset settings         Restore theme or layout defaults

Themes and layouts must be separate concepts. For example, a player
should be able to use a Gothic theme with a compact layout, or a
minimalist theme with an expanded dashboard.

## 15. Technical and architectural requirements

The visual sheet is not the underlying character system. Authoritative
character data must remain in Foundry's existing Actor and Item
documents.

The implementation must be based on the actual D&D5e 6.1.2 source code,
not guessed selectors, undocumented data paths, or assumptions from
older versions.

### 15.1 Required engineering principles

**Data integrity:** Never replace native Actor or Item data with a
parallel storage implementation.

**Native APIs:** Use native Foundry and D&D5e methods for actions,
rolls, updates, activities, and document operations.

**Minimal invasive changes:** Prefer supported sheet extension and
rendering mechanisms. Avoid unnecessary monkey-patching of system
classes.

**Theme isolation:** Theme CSS must not unintentionally affect other
Foundry windows, other character sheets, or unrelated applications.

**Persistent configuration:** Store character-specific presentation
preferences separately from mechanical character data.

**Failure handling:** Missing items, missing images, unusual character
configurations, and unsupported extensions must not cause the sheet to
crash.

**Permission handling:** Players must not gain the ability to edit data
they are not authorized to change.

**Accessibility:** Interactive controls must remain readable,
discoverable, and usable at different window sizes.

**Version discipline:** Pin implementation research and testing to
Foundry V14 and D&D5e 6.1.2. Do not silently rely on APIs or data
structures from another D&D5e release.

**Graceful degradation:** If an optional feature or third-party
integration is unavailable, the sheet should continue to function and
explain or omit the unsupported integration without breaking core
functionality.

### 15.2 Source audit requirement

Before implementation, inspect the exact 6.1.2 source code and identify:

-   The original character sheet class and templates.
-   All rendered sections and controls.
-   All event listeners and handlers.
-   All roll and activity workflows.
-   All Actor and Item data dependencies.
-   All document update paths.
-   All drag-and-drop handlers.
-   All context menus and tooltips.
-   All advancement and rest workflows.
-   All conditional rendering and permission checks.
-   All relevant hooks and extension points.

Do not assume that a visible button's behavior can be reproduced by
calling a similarly named method. Trace the actual 6.1.2 implementation.

## 16. Quality assurance and acceptance testing

The implementation must be tested against a broad range of character
configurations.

  Test character                         Purpose
  -------------------------------------- ---------------------------------
  Level 1 Fighter                        Basic martial character
  Level 10 Wizard                        Full spellcasting
  Level 8 Rogue                          Expertise and skills
  Level 12 Cleric                        Spellcasting and healing
  Level 10 Paladin                       Half-caster and class resources
  Fighter/Rogue multiclass               Multiple class progression
  Character with no spells               Empty spellcasting state
  Character with many items              Large inventory
  Character with multiple effects        Effect and condition handling
  Character with exhaustion              Multi-level exhaustion
  Character with custom features         Extensibility
  Character with unusual creature type   Flexible identity handling

Each character must be tested using the original sheet and the
redesigned sheet. Verify that both interfaces operate on the same
underlying documents and that actions produce equivalent results.

### 16.1 Mandatory acceptance criteria

1.  All original character data remains intact after enabling the
    module.
2.  All original native interactions remain operational.
3.  All eight tabs work correctly, including the new Overview.
4.  The five favorite slots work with items, spells, and features.
5.  Overview HP controls update the real character data.
6.  All skill and saving throw buttons execute native rolls.
7.  Multiclass characters display correctly.
8.  Spellcasting and non-spellcasting characters display correctly.
9.  All themes preserve the same functional capabilities.
10. Changing themes never changes character mechanics.
11. The module can be disabled without leaving altered character data.
12. No uncaught JavaScript errors occur during normal character sheet
    operation.
13. Permission restrictions are respected.
14. Drag-and-drop and compendium workflows remain functional.
15. Rest, advancement, and activity workflows remain native.
16. The UI remains usable at supported sheet sizes and different
    resolutions.

## 17. Source material and reference hierarchy

The implementation AI should use these sources in order of importance.

### 17.1 Official D&D5e 6.1.2 source code

Primary implementation reference for sheet behavior, Actor data, Item
data, activities, rendering, and interactions.

https://github.com/foundryvtt/dnd5e/tree/release-6.1.2

### 17.2 Official D&D5e Foundry package

System features, supported version information, and package
documentation.

https://foundryvtt.com/packages/dnd5e/

### 17.3 Foundry VTT API documentation

ApplicationV2, document models, sheets, hooks, rendering, and UI
extension mechanisms.

https://foundryvtt.com/api/

### 17.4 Official D&D5e release history

Version-specific changes and compatibility considerations.

https://github.com/foundryvtt/dnd5e/releases

The developer must verify that the referenced source branch and APIs
correspond to the actual installed 6.1.2 release. If a link or branch is
unavailable, locate the exact tagged release or packaged source rather
than substituting the current development branch.

## 18. Source-to-feature traceability matrix

Before coding, produce a traceability matrix with at least these
columns:

  Column                   Purpose
  ------------------------ --------------------------------------
  Original component       Existing sheet element
  Original functionality   What it does
  Source location          Exact 6.1.2 file, class, or template
  Data dependencies        Actor or Item fields
  Event handlers           Original interactions
  Native API               Methods and workflows used
  Redesigned component     New visual replacement
  Test case                How preservation is verified

This matrix is mandatory. It prevents an implementation from reproducing
the visible appearance while omitting functionality hidden in the
original implementation.

Every native control and workflow identified during the source audit
must map to either a preserved redesigned control or a documented reason
why it is not applicable to the current Actor.

## 19. Decisions established

  -----------------------------------------------------------------------
  Requirement                         Decision
  ----------------------------------- -----------------------------------
  Target Foundry                      V14

  Target system                       D&D5e 6.1.2

  Original functionality              Preserve everything

  New functionality                   Explicitly encouraged

  Overview                            New first tab

  Overview header/sidebar             Not displayed

  HP controls                         Direct management

  Saving throws                       All six

  Quick skills                        Perception, Investigation, Insight,
                                      Stealth, Athletics

  Favorites                           Five customizable slots

  Favorite types                      Items, spells, features, and
                                      supported activities

  Standard tabs                       Seven retained

  Total tabs                          Eight

  Themes                              Many

  Layouts                             Many

  Per-character themes                Planned

  Global default theme                Planned

  Theme/layout separation             Required
  -----------------------------------------------------------------------

## 20. Open design decisions

The following areas require further product and visual-design decisions
before the final implementation prompt is complete:

-   Whether themes are fundamentally different sheet designs or
    primarily visual skins.
-   The number and identity of initial theme families.
-   The number and identity of initial layout presets.
-   Which panels can be rearranged, resized, hidden, or added.
-   Whether players can create and save their own themes.
-   Whether GMs can enforce or recommend themes.
-   Whether theme and layout preferences are per-user, per-character, or
    both.
-   How the Overview dashboard should arrange its portrait, HP controls,
    combat statistics, quick rolls, and favorites.
-   Which third-party module integrations should be officially
    supported.

## 21. Final implementation principle

Character Atelier must be treated as a complete character-sheet redesign
and extension, not a cosmetic mockup.

The original D&D5e 6.1.2 character sheet is the functional reference.
The redesigned interface must preserve its supported document
operations, rolls, activities, rest and advancement workflows, item
management, effects, permissions, and integrations while providing a
substantially richer visual and customization experience.

No theme, layout, animation, or visual effect may take priority over
data integrity, native functionality, compatibility, or usability.
