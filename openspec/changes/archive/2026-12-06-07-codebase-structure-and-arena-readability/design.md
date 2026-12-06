# Design

## Context

See `proposal.md` for the motivation and scope. The source now separates `app`, `features`, `game`, and `audio`, but several large modules still combine orchestration, domain operations, rendering, and presentation. Current examples include `src/features/arena/game-screen.tsx`, `src/game/arena/arena-session.ts`, and `src/game/arena/rendering/canvas-renderer.ts`; the surrounding modules and import graph must be mapped before each extraction.

The project requires game rules to remain testable outside React, per-frame state to stay out of React, and browser APIs to initialize only on the client. Tailwind is already installed. The existing `revolver-combat` spec requires six radial slots, translucent weapon sectors, and hover highlighting. The revised scope improves their visual layering, adds browser-safe weapon-specific SFX without changing combat rules, and exposes current stash item details through accessible UI.

## Goals / Non-Goals

**Goals:**

- Establish cohesive domain and feature boundaries that make ownership and dependency direction clear.
- Make structural changes in small, behavior-preserving slices with tests at each boundary.
- Separate class implementations, type/interface contracts, constants, standalone helpers, and tests into their own dedicated modules and trees.
- Colocate the majority of component styling with React components using Tailwind utilities.
- Keep idle weapon hardware and sectors behind enemies and active combat information, with clear foreground emphasis for the hovered weapon.
- Activate procedural SFX from user input and make each attacking weapon type audibly distinguishable.
- Shape Tesla's cue as an electrical crackle and Scatter's as a short, punchy shotgun-like blast.
- Let players inspect effective stash weapon stats and chip effects by pointer hover or keyboard focus.

**Non-Goals:**

- Rewriting the simulation, changing balance, combat rules, run progression, or persistence.
- Moving files solely to satisfy a line-count target or imposing an arbitrary file-size limit.
- Splitting individual class methods into separate files or introducing abstractions that have no distinct responsibility.
- Replacing all CSS with utilities when a scoped stylesheet is clearer.
- Adding visual/audio assets, dependencies, a backend, or a new rendering framework.
- Automatically opening a browser from `npm run dev`; the command prints its URL for manual use.
- Changing combat balance, weapon behavior, or inventory contents to support item inspection.

## Engineering Principles

The formulations below summarize the principles' primary sources linked in [References](#references). DRY's canonical sentence is quoted because it is especially easy to misread as "remove all similar code." These principles are decision aids, not a scorecard: apply them where relevant, explain trade-offs, and do not manufacture classes, interfaces, inheritance, indirection, or abstractions just to claim compliance. The dedicated file roles below are an explicit project constraint for this change, not a reason to create new abstractions without a real responsibility.

### SOLID

| Principle | Canonical formulation | Application to this change |
| --- | --- | --- |
| **S — Single Responsibility (SRP)** | A module has one reason to change; responsibility is tied to the stakeholder or policy it serves. | Give each class, type/interface contract, constants group, and standalone helper responsibility a dedicated module. Keep a class's methods with that class; do not combine unrelated categories in one implementation file. |
| **O — Open/Closed (OCP)** | A module is open to extension and closed to modification. | Protect stable boundaries from recurring variations. This is not a ban on editing code when requirements change; do not add plugin registries or extension points for the current fixed weapon set unless real change patterns justify them. |
| **L — Liskov Substitution (LSP)** | A subtype must be usable wherever its base type is expected without breaking the base type's behavioral contract. | Apply when implementations are substitutable. Preserve `EnemyState`-style contracts if variants share them; do not introduce inheritance where a discriminated union or plain function is clearer. |
| **I — Interface Segregation (ISP)** | A client should not be forced to depend on operations it does not use. | Keep contracts narrow and place them in dedicated type/interface modules. Do not introduce interfaces solely to wrap a component, method, or hypothetical implementation. |
| **D — Dependency Inversion (DIP)** | High-level policy and low-level details depend on abstractions; abstractions do not depend on details. | Keep game rules independent of React, Next.js, DOM, Canvas lifecycle, and browser storage. Put adapters at the boundary, and introduce an abstraction only where it meaningfully protects a dependency or enables a real test seam. |

### KISS

**Canonical maxim:** “Keep It Simple, Stupid,” attributed to engineer Kelly Johnson by Lockheed Martin. It is an engineering maxim, not a precise software conformance standard.

**Application here:** choose the clearest design that fully satisfies the accepted requirements. Avoid unnecessary layers, clever generic machinery, excessive configuration, and abstraction for hypothetical future needs. Do not confuse simplicity with removing useful tests, boundaries, or behavior.

### DRY

**Canonical formulation:** “Every piece of knowledge must have a single, unambiguous, authoritative representation within a system.” — Andy Hunt and Dave Thomas, *The Pragmatic Programmer*.

**Application here:** remove duplicated knowledge and rules that must stay synchronized. Similar-looking code is not automatically duplicated knowledge: keep it separate when it expresses different policies, has different owners, or is likely to change for different reasons. Prefer one source of truth for shared configuration and behavior, not a shared helper that obscures meaningful differences.

### GRASP

GRASP (General Responsibility Assignment Software Patterns) names nine patterns for deciding where responsibilities belong. The definitions below summarize Craig Larman's treatment; apply the relevant patterns rather than forcing every pattern into every module.

| Pattern | Canonical intent | Application to this change |
| --- | --- | --- |
| **Information Expert** | Assign a responsibility to the object/module that has the information needed to fulfill it. | Keep loadout rules with loadout state and combat decisions with the domain data they use, unless that would create undesirable coupling. |
| **Creator** | Prefer a creator that contains, aggregates, records, closely uses, or has the initialization data for the created object. | Keep creation near the owner or the data needed to initialize an entity; avoid unrelated factories with no real creation policy. |
| **Controller** | Assign a system event to a non-UI object that coordinates the operation and delegates the work. | Keep screen/application orchestration thin; delegate game rules to domain modules and presentation to feature components. |
| **Low Coupling** | Reduce unnecessary knowledge and dependencies between collaborating units. | Preserve explicit dependency direction and avoid import cycles or cross-feature reach-through. |
| **High Cohesion** | Keep responsibilities that strongly belong together within one unit. | Group code that changes together; separate unrelated UI, domain, rendering, and browser-adapter concerns. |
| **Polymorphism** | Use type-specific behavior when behavior varies by type. | Use the existing weapon discriminated union and exhaustive dispatch where that is simpler; class inheritance is not required. |
| **Pure Fabrication** | Create a non-domain service/module when assigning work to a domain object would reduce cohesion or increase coupling. | Add a helper/service only for a clear responsibility (for example, a rendering adapter), not as a generic home for displaced code. |
| **Indirection** | Introduce an intermediary to decouple elements that should not depend directly on one another. | Use the application/browser boundary for Canvas and input integration; avoid extra indirection where direct composition remains clear. |
| **Protected Variations** | Identify a likely source of variation and protect stable parts behind an appropriate boundary. | Keep renderer/UI contracts stable against simulation internals, but do not protect speculative variation with unused extension points. |

### YAGNI

**Canonical expansion:** “You Aren't Gonna Need It.” Martin Fowler describes it as avoiding implementation of a presumed future capability before it is needed.

**Application here:** implement the refactoring and visual requirements in this change, but do not build speculative plugin systems, generic component frameworks, or future weapon capabilities. Making existing code easier to change is not itself a violation of YAGNI; Fowler explicitly distinguishes refactoring for changeability from implementing presumptive features.

### Review Checklist

For each substantial extraction or abstraction, and again during final review:

1. What responsibility does this unit own, and which change requests should affect it? (SRP, Information Expert, High Cohesion)
2. Are its dependencies and consumers necessary and narrow? (Low Coupling, ISP, DIP)
3. Is repeated code the same knowledge and policy, or merely similar syntax? (DRY)
4. Is this extension point needed by a real variation, or only imagined? (OCP, Protected Variations, YAGNI)
5. Is there a simpler design that still meets the requirement and remains testable? (KISS)
6. If substitutable implementations or type-specific behavior exist, do they preserve their contracts without needless inheritance? (LSP, Polymorphism)

Treat a "no" as a prompt to reconsider or explain the trade-off, not as an automatic instruction to add another layer. SOLID and GRASP originated in object-oriented design; apply their responsibility and dependency insights to TypeScript modules without forcing an object-oriented structure.

## Decisions

### Separate implementation, contracts, constants, helpers, and tests

Use a dedicated module for each primary class and each top-level type/interface contract. Put constants in dedicated domain constants modules and standalone pure helpers in dedicated helper modules; do not mix these categories into an implementation file. Keep class methods with their class, and group constants or helpers only when they share one clear owner and reason to change. This is a file-organization rule, not a reason to add wrappers or abstractions.

Move tests from `src/` into a parallel `tests/` tree that mirrors the source ownership, for example `tests/game/arena/rendering/canvas-renderer.test.ts` for `src/game/arena/rendering/canvas-renderer.ts`. Update `vitest.config.mts` to discover `tests/**/*.test.ts`; keep test-only fixtures and helpers under the corresponding test domain.

**Alternative considered:** Keep tests beside implementation and colocate small contracts/helpers. This is convenient for navigation in smaller codebases, but conflicts with the confirmed project requirement for separate source/test trees and makes the category boundaries harder to scan.

### Organize by feature and domain, while preserving dependency direction

Use the Next.js app layer for routes and composition, feature-oriented modules for React presentation and browser integration, and domain-oriented modules for simulation behavior. A candidate shape is:

```text
src/
  app/                  routes and application entry points
  features/              React feature UI and browser-facing adapters
    arena/
    loadout/
    menu/
    rewards/
    results/
    settings/
  game/                  plain-TypeScript game rules and state
    arena/
    combat/
    entities/
    loadout/
    progression/
    shared/
    config/
  audio/                 client-side sound implementation and preferences
tests/                   tests mirroring feature and domain ownership
```

### Confirmed responsibility and dependency map

The inventory confirms that the current top-level folders are sensible, but several entry-point and engine modules combine responsibilities. These are the owners for the planned moves; they are not a mandate to relocate every file.

| Current source and evidence | Responsibility to keep together | Destination owner and boundary |
| --- | --- | --- |
| `src/app/page.tsx` and `src/app/test-arena/test-arena-client.tsx` | Route composition and test-scenario selection. The test route consumes test loadouts from the game domain. | Keep routes in `app/`; delegate presentation to `features/arena` and keep scenario loadout creation in `game/loadout`. Routes must not acquire simulation rules. |
| `src/features/arena/game-screen.tsx` | At 1,193 lines, it still owns session lifecycle, UI subscriptions, run state, and several feature interactions despite prior UI extraction. | Keep only screen-level composition and shared lifecycle here. Move cohesive presentation/state to the existing `features/menu`, `loadout`, `rewards`, `results`, and `settings` owners; keep contracts and helpers in dedicated modules. |
| `src/features/arena/arena-canvas.tsx`, `src/features/arena/browser-frame-scheduler.ts`, and `src/game/engine/canvas-viewport.ts` | The feature adapter owns Canvas lifecycle, browser sizing, pointer/drag events, and scheduling; viewport math and hit-testing are pure game logic. | Keep browser APIs under `features/arena`; keep reusable numeric viewport/arena geometry in `game`. Do not move browser event handling into simulation modules. |
| `src/game/arena/arena-session.ts` | At 1,112 lines, it coordinates run lifecycle and simulation while also handling multiple commands and assembling render state. | Keep session orchestration in `game/arena`; extract domain policy only to its owning combat, progression, loadout, or rendering module. Put types, constants, and helpers in their dedicated modules, and preserve `ArenaSession` behavior. |
| `src/game/loadout/loadout-state.ts`, `src/game/loadout/loadout-operations.ts`, and `src/game/loadout/weapon-progression.ts` | These modules own loadout creation, stash/slot/chip operations, fusion/reforge, and effective weapon-stat derivation. | Keep each policy with the loadout domain; separate public contracts, constants, and pure helpers from implementation, and preserve the test-route presets and session-facing behavior. |
| `src/game/arena/rendering/canvas-renderer.ts` and `src/game/arena/arena-render-state.ts` | At 1,250 lines, the renderer still combines scene orchestration, weapon palettes, local drawing contracts, and drawing for sectors, slots, enemies, rewards, effects, Eclipse, and readouts. | Keep renderer-neutral snapshots in `arena-render-state`; separate renderer constants/types/helpers and split drawing by cohesive scene responsibility. Preserve a clear render integration boundary and keep simulation modules independent of Canvas. |
| `src/game/arena/game-loop.ts`, `src/features/arena/keyboard-input.ts`, and `src/features/arena/visibility-input.ts` | The game loop owns simulation timing; feature modules bind keyboard and document-visibility browser events. | Keep simulation state and time rules in `game/arena`; own browser scheduling and event bindings in `features/arena`. Inject adapters at composition time so game tests do not require browser globals. |
| `src/audio/`, `src/game/engine/game-ui-bridge.ts`, and `src/game/arena/arena-session.ts` | SFX generation is separate from simulation; the bridge currently carries a generic `weapon-fire` cue for every attacking type, and browser playback is not activated from a user action. | Keep Web Audio in the client-side audio owner, publish a typed weapon-specific cue at the game/UI boundary, and activate playback from a direct user gesture. The passive Amplifier emits no firing cue. |
| `src/game/config/`, `src/game/entities/`, and focused `src/game/engine/` systems | Config owns tunable values; entity modules own entity behavior; combat, reward, and progression systems have domain owners. | Keep these owners unless a concrete dependency or responsibility demonstrates a better destination. Apply the same type/constants/helper separation without performing a blanket directory rename. |

The observed dependency direction is: `app` composes `features`; features adapt browser/UI events and consume game snapshots; `game/arena` coordinates combat, loadout, progression, entities, and config; rendering consumes renderer-neutral game data. `game/` must remain free of React, Next.js components, and DOM UI. Keep browser scheduling and event-binding adapters at the feature boundary. No barrel files should be added to conceal dependencies or cycles.

The current baseline has 47 test files, all discovered from `src/**/*.test.ts` by `vitest.config.mts`; they are colocated with production code. Move them to a `tests/` tree that mirrors their owners, update the Vitest include pattern, and preserve integration assertions while splitting large suites. `arena-session.test.ts`, `loadout-state.test.ts`, and `canvas-renderer.test.ts` remain important integration/domain suites; renderer tests must also prove layer order when idle hardware or sectors overlap enemies. Do not add a UI-testing dependency solely to satisfy the refactor.

Applying the Engineering Principles checklist to this map confirms a clear owner for each planned move: SRP/GRASP assign rules to their domain experts and UI to its feature; DIP/low coupling require browser adapters and drawing to stay outside simulation policy; ISP favors narrow feature props and renderer inputs; DRY keeps shared rules and render contracts authoritative without merging distinct policies; KISS/YAGNI limit relocation to evidenced boundaries; OCP/LSP keep the fixed weapon discriminated union and existing behavior contracts rather than adding speculative plugin or inheritance layers. Revisit these checks for each substantial extraction and record a deliberate trade-off if an owner boundary must differ.

The current directory map is a starting point, not a requirement to move every file into a preselected folder. First map imports and ownership, then move one responsibility at a time. Keep `src/game` independent of React, Next.js components, and DOM UI. Keep Canvas, keyboard, frame scheduling, and other browser-facing adapters at the feature/application boundary.

Enforce the confirmed file roles throughout the migration: one primary class per implementation file; top-level types and interfaces in dedicated type modules; constants in dedicated domain constants modules; standalone pure helpers in dedicated helper modules. Class methods stay with their class. Do not place unrelated declarations or categories together, and do not split individual methods into files. Keep explicit imports and avoid blanket barrels that hide dependency cycles. Put every test under the mirrored `tests/` path, never beside production source.

**Alternative considered:** Preserve the existing `engine/entities/config` structure and only extract the four largest files. This is lower-risk initially, but does not sufficiently address discoverability in the larger engine area. The migration therefore permits domain grouping, while requiring each move to be justified by the dependency map.

### Refactor in vertical slices with behavior checks

Record a baseline, then separate UI composition, game-session coordination, loadout operations, and Canvas rendering in small slices. Keep or add focused tests around existing behavior before moving a responsibility; update imports and mirrored `tests/` paths with each move instead of combining a large path rewrite with behavioral changes.

The UI boundary continues to receive semantic events and throttled HUD snapshots. The game loop and simulation remain outside React state. Rendering consumes typed snapshots and does not become an owner of simulation state.

**Alternative considered:** Rewrite the application structure in one pass. This would create a large review surface, make regressions harder to localize, and conflict with the project's incremental change approach.

### Use Tailwind for component-owned styling, with narrow CSS exceptions

Move layout, spacing, typography, color, responsive behavior, and ordinary interaction states into Tailwind classes beside the React component as that component is extracted or edited. Keep `globals.css` for the Tailwind entry point, reset/base rules, theme tokens, and truly global behavior. Use a colocated CSS Module for complex selectors, pseudo-elements, or animation when a long or opaque utility expression would be harder to maintain. Keep Canvas-drawn visuals in the renderer rather than trying to express them as DOM styles.

Migrate one UI slice at a time and verify its responsive states before removing its old global selectors. Preserve useful design tokens as CSS variables rather than duplicating raw values throughout the UI.

**Alternative considered:** Make every style a Tailwind class or use CSS Modules for all component styles. The first can make complex effects unreadable; the second would leave the installed utility framework underused for common component styling.

### Activate procedural audio from user input and distinguish weapon cues

The browser-facing UI must call the audio player's activation method synchronously from a direct user gesture such as starting or resuming a run. Do not rely on an animation-frame callback or a later simulation event to unlock Web Audio. Keep audio initialization client-only, preserve the saved SFX volume, and let gameplay continue if browser audio is unavailable or playback is rejected.

Carry the attacking weapon type through the semantic audio cue boundary. Give Gatling, Scatter, Railgun, and Tesla distinct procedural profiles; rate limiting must not let one weapon type silence another type's cue. The Amplifier remains silent because it does not attack. Keep the existing no-external-audio-assets and no-background-music constraints.

**Alternative considered:** Keep one generic cue and try to vary it inside the audio player without passing weapon identity. This hides policy at the wrong boundary and cannot reliably select a type-specific sound.

### Render each weapon with its own compact visual language

Separate weapon-slot drawing from the main arena orchestration and dispatch by the existing weapon type. Use simple geometric silhouettes and restrained type-specific accents so each weapon remains identifiable at slot scale; the exact shapes and palette can be tuned during implementation. Keep the Amplifier's existing identity while bringing Gatling, Scatter, Railgun, and Tesla to the same level of visual distinction. Do not add external images or alter slot positions.

Keep the aiming sectors translucent and behind enemies. Draw idle weapon hardware behind enemies, pickups, and attack feedback so its position cannot materially obscure them. When a weapon is hovered, bring only that weapon's hardware and existing sector highlight into clear foreground emphasis. Preserve weapon identity without hover, keep the core and other combat information readable, and do not change slot geometry, targeting, or hit-testing.

Keep deterministic renderer tests for type dispatch and layer order, including cases where idle hardware or sectors overlap enemies. Also inspect normal, crowded, Eclipse, hover, and narrow-viewport scenes in a running browser; operation counts and alpha assertions alone do not prove that the rendered scene is readable. Tune opacity only after those checks.

The hovered-weapon readout is drawn in arena world coordinates, so its font and panel must be large enough to remain legible after the Canvas viewport scale is applied. Scale its layout together when the available world width is constrained, keep it inside the canvas bounds, and preserve its existing content and upper-left placement.

**Alternative considered:** Draw all hardware after enemies and reduce its opacity. This still lets hardware cover important pixels; placing idle hardware behind entities preserves their visibility, while hover is the explicit inspection state that may raise one weapon.

## Audio Identity and Inventory Inspection

Keep weapon sound synthesis in the procedural audio boundary. Preserve the existing per-weapon cue routing, SFX volume scaling, and no-external-assets constraint. Refine Tesla toward a brief, irregular high-frequency electrical crackle and Scatter toward a sharp, low-bodied percussive blast with a crisp transient and short tail. Do not change attack timing or the other weapon identities. Unit tests should protect the selected cue components and envelopes; final likeness is subjective, so listen to both in the browser at representative SFX volumes.

Render stash inspection as DOM UI associated with each occupied quickbar cell, not as Canvas text or a new simulation state. Reuse the loadout's effective-weapon calculations and configured chip effects as the source of truth. Weapon details include progression-adjusted characteristics, attached chip effects, and type-specific attack values; chip details include stack count, per-chip benefit, and affix effects. Do not duplicate combat formulas in the UI.

Show the same detail panel on pointer hover and keyboard focus, associate it accessibly with its cell, and keep it non-interactive so it does not disrupt dragging or selection. Position it so it remains legible and unclipped at desktop and narrow viewport widths. Cover detail formatting and hover/focus visibility with focused tests, then verify placement in the browser.

## Risks / Trade-offs

- [Broad relocation creates import churn and can introduce cycles] → Move one responsibility at a time, map dependency direction first, and avoid moving cohesive modules without a clear benefit.
- [Strict module separation creates excessive indirection or import churn] → Split by the agreed file roles, keep class methods with their class, keep constants/helpers grouped by one owner, and do not create one file per method.
- [Moving tests breaks test discovery or relative imports] → Mirror source ownership under `tests/`, update `vitest.config.mts`, and run the moved test group after each slice.
- [Visual differences are difficult to assert with unit tests alone] → Keep deterministic renderer tests and review representative arena states at desktop and narrow viewport sizes.
- [Utility-heavy markup can become harder to read than the original CSS] → Allow colocated CSS Modules for genuinely complex effects and extract a component when it has a coherent visual responsibility.
- [Idle hardware can obscure enemies when drawn above them] → Keep sectors and idle hardware behind gameplay entities; raise only the hovered weapon and verify the overlapping scene.
- [Browser autoplay policy can leave SFX silent] → Activate Web Audio synchronously from a user gesture and test playback after start/resume in a real browser.
- [An existing dev or production server can occupy ports or share build artifacts] → Verify the running process and printed URL, run one server for this workspace at a time, and do not stop a user-owned process without approval.
- [Moving component styles can cause subtle responsive regressions] → Migrate alongside component extraction and compare all supported layout states before deleting the corresponding global selectors.
- [Item details can drift from combat values] → Derive weapon data from existing effective-stat logic and chip values from configuration; test representative progressions and affixes.
- [A quickbar tooltip can be clipped or obscure nearby controls] → Exercise hover and keyboard focus at desktop and narrow widths, keeping the detail panel non-interactive.
- [Procedural cues can be technically distinct but still miss their intended identity] → Listen to Tesla and Scatter in-browser and tune their sound shape without external assets or changes to weapon timing.

## Integration Review Notes

- The previous implementation extracted features but left `game-screen.tsx`, `arena-session.ts`, and `canvas-renderer.ts` at 1,193, 1,112, and 1,250 lines respectively. These modules remain in scope for the revised responsibility and file-role audit.
- Tests are currently colocated under `src/` and `vitest.config.mts` only discovers `src/**/*.test.ts`; the revised plan moves them to a mirrored `tests/` tree and updates discovery.
- The renderer does draw occupied hardware with an idle alpha of `0.62`, but its current draw order places hardware after enemies. Existing operation-count and alpha tests do not establish enemy readability under overlap; the revised visual acceptance criteria remain unverified.
- `arena-session.ts` currently emits the same generic `weapon-fire` cue for every attacking type, and application code does not call audio activation from a user gesture. The revised audio behavior remains unverified until browser testing.
- The standard `npm run dev` command is `next dev` and does not auto-open a browser. A second dev attempt exited because another Next dev server already held the project lock; the live processes must be identified rather than terminated automatically.

## Migration Plan

1. Inventory current responsibilities, imports, declarations, tests, CSS selectors, and process/port state; run tests, lint, and build as a baseline without starting a second server over an existing user process.
2. Define the strict file-role map and mirrored `tests/` tree. Update Vitest discovery and move tests in dependency-sized groups, preserving their coverage.
3. Extract remaining feature UI and session responsibilities, separating class implementations, contracts, constants, and standalone helpers while preserving the game/runtime boundary.
4. Split loadout and Canvas rendering responsibilities into cohesive owner modules. Keep idle hardware and sectors behind enemies, then raise only the hovered weapon; verify layer order with tests and representative browser scenes.
5. Update the audio cue contract to carry weapon identity, activate Web Audio directly from start/resume gestures, and implement distinct procedural profiles for attacking types. Verify every type, volume zero, browser denial/unavailability, and Amplifier silence.
6. Verify `npm run dev` with exactly one Next dev server, open the printed URL manually, and confirm the route and current assets load. Do not require automatic browser launch or terminate an existing process without approval.
7. Run the complete test, lint, and production-build checks; inspect normal, crowded, Eclipse, hover, and narrow-viewport states. If a slice regresses, correct that slice before continuing.

There are no persistent-data or deployment migrations. The rollback unit is an individual structural or UI slice.

## References

- [Robert C. Martin — Single Responsibility Principle](https://blog.cleancoder.com/uncle-bob/2014/05/08/SingleReponsibilityPrinciple.html)
- [Robert C. Martin — Open/Closed Principle](https://blog.cleancoder.com/uncle-bob/2014/05/12/TheOpenClosedPrinciple.html)
- [Robert C. Martin — Liskov Substitution Principle](https://objectmentor.com/resources/articles/lsp.pdf)
- [Robert C. Martin — Interface Segregation Principle](https://objectmentor.com/resources/articles/isp.pdf)
- [Robert C. Martin — Dependency Inversion Principle](https://objectmentor.com/resources/articles/dip.pdf)
- [Lockheed Martin — Kelly Johnson: Architect of Air](https://www.lockheedmartin.com/en-us/news/features/history/johnson.html)
- [Andy Hunt and Dave Thomas — DRY, *The Pragmatic Programmer*](https://media.pragprog.com/articles/may_04_oo1.pdf)
- [Craig Larman — *Applying UML and Patterns*, 3rd edition (Pearson)](https://www.pearson.com/en-us/subject-catalog/p/Larman-Applying-UML-and-Patterns-An-Introduction-to-Object-Oriented-Analysis-and-Design-and-Iterative-Development-3rd-Edition/P200000000422/9780131489066)
- [Martin Fowler — YAGNI](https://martinfowler.com/bliki/Yagni.html)
