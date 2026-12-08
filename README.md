# 🎮 SpinFall

SpinFall is a browser-based 2D survival roguelike about defending a central core. Rotate a six-slot weapon platform, build a loadout, and survive escalating enemy waves in a neon arena.

This repository is also a **demonstration project for learning OpenSpec**. Its feature proposals, specifications, design notes, and task lists show how a game can be developed incrementally with a spec-driven workflow—from defining requirements to implementing and validating changes.

## 📺 Demo

**Play in your browser:** [SpinFall](https://kriswhitch.github.io/SpinFall/)

<details>
<summary><b>Click here to see a gameplay video</b></summary>

https://github.com/user-attachments/assets/bbca1063-aeaa-464a-8929-4bfa4229622c
</details>

## ✨ Highlights

- Rotate the core's weapon platform to aim its six radial slots. Equipped weapons attack automatically.
- Assemble and edit a loadout, then improve weapons through run-based rewards and upgrades.
- Open the in-game Guide for the objective, mechanics, controls, and illustrated enemy profiles.
- Survive the timed Eclipse encounter and its boss, then hold out through the final assault.
- Play with a responsive Canvas arena, a dark sci-fi visual style, and procedurally generated sound effects.
- Explore the OpenSpec artifacts that document the game's planned capabilities and implementation history.

## 🕹️ How to Play

1. Start a run and prepare your weapon loadout.
2. Rotate the platform to bring weapons to bear on incoming enemies. Weapons select targets and fire automatically according to their own rules.
3. Collect run rewards, improve your arsenal, and protect the core.
4. Survive the full run—including the Eclipse and final assault—to win.

### 🎛️ Controls

| Input | Action |
| --- | --- |
| **A** / **Left Arrow** | Rotate counterclockwise |
| **D** / **Right Arrow** | Rotate clockwise |
| **Q** / **E** | Quick 180-degree turn |
| **Space** | Pause or resume |
| **Escape** | Open or close run options |

#### 📱 Mobile Controls

| Gesture | Action |
| --- | --- |
| **Swipe** across the arena | Rotate the platform during combat |
| **Tap** a stash item | View item details |
| **Tap** an item, then a turret slot | Equip a weapon or apply a chip |
| **Drag** an item onto a turret slot | Equip a weapon or apply a chip |
| **Tap** a turret weapon, then a stash cell | Return the weapon to the stash |
| **Drag** a turret weapon to the stash | Return the weapon to the stash |
| **Drop** a weapon onto another stash weapon | Swap their positions |

Loadout changes are available before a run starts or while the game is paused.

### 👾 Enemy Roles

| Enemy | Role |
| --- | --- |
| **Swarmer** | Fast, numerous threat. |
| **Tank** | Slow, durable threat. |
| **Splitter** | Creates three weaker, faster fragments when defeated. |
| **Conductor** | Speeds up nearby enemies. |
| **Phaser** | Warns before teleporting. |
| **Bastion** | Its active shield reduces damage to itself and nearby enemies. |
| **Eclipse (Boss)** | Advances toward the core and remains invulnerable while any Obelisk survives. |
| **Obelisk** | Stationary objective that must be destroyed to expose the Eclipse boss. |

## 📚 OpenSpec Learning Project

OpenSpec is used here to organize development as a sequence of reviewable changes. Each change records the problem and scope before implementation, then breaks the work into specifications and actionable tasks. The archived changes provide examples of how requirements evolve alongside a working codebase.

Start exploring:

- [`openspec/project.md`](./openspec/project.md) — product goals, architecture boundaries, and development conventions.
- [`openspec/roadmap.md`](./openspec/roadmap.md) — the intended sequence and scope of the game's major changes.
- [`openspec/specs/`](./openspec/specs/) — current capability specifications.
- [`openspec/changes/`](./openspec/changes/) — active and archived change proposals, designs, specifications, and task lists.

The roadmap is planning context, not blanket approval for future work. Changes are proposed and reviewed individually before implementation.

## 🧰 Technology

### 💻 Application

- **Next.js 16** with the App Router
- **React 19**
- **TypeScript**
- **Tailwind CSS 4**
- **Canvas 2D** for the game arena
- **Web Audio API** for procedural sound effects

### 🧪 Quality

- **Vitest** for unit tests
- **ESLint** for linting
- OpenSpec artifacts for requirements, planning, and change tracking

## 🚀 Run Locally

Requirements: **Node.js 20.9 or newer** and **npm**.

```bash
git clone https://github.com/KriSWhitch/SpinFall.git
cd SpinFall
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

## 🌐 GitHub Pages

SpinFall can be hosted as a static site for free. Gameplay runs entirely in the browser and does not need a backend. The [Pages workflow](./.github/workflows/deploy-pages.yml) builds the site for the `/SpinFall/` project path and deploys it after pushes to `main` or a manual workflow run.

Set **Settings → Pages → Build and deployment → Source** to **GitHub Actions**. The workflow reports a failure if Pages is not configured. The live game is published at the [SpinFall project site](https://kriswhitch.github.io/SpinFall/).

To build the static export locally:

```bash
# macOS or Linux
STATIC_EXPORT=true npm run build
```

```powershell
# Windows PowerShell
$env:STATIC_EXPORT = "true"
npm run build
Remove-Item Env:STATIC_EXPORT
```

The export is written to `out/`. The regular `npm run build` and `npm run start` workflow remains available for local production testing.

## 🧪 Validation

Run the project's tests, lint checks, and production build:

```bash
npm test
npm run lint
npm run build
```

To run the production build locally:

```bash
npm run start
```

## 🗂️ Repository Map

| Path | Purpose |
| --- | --- |
| [`src/app/`](./src/app/) | Next.js routes and application entry points |
| [`src/components/`](./src/components/) | Game screen and Canvas integration |
| [`src/game/engine/`](./src/game/engine/) | Arena simulation, combat, input, progression, and rendering logic |
| [`src/game/entities/`](./src/game/entities/) | Enemy and combat entity behavior |
| [`src/game/config/`](./src/game/config/) | Game, arena, and progression configuration |
| [`src/audio/`](./src/audio/) | Procedural sound effects and volume preference |
| [`openspec/`](./openspec/) | OpenSpec configuration, project context, roadmap, specifications, and changes |

## 🧭 Project Notes

SpinFall is a client-side learning and demonstration project, not a hosted online service. It has no account system or game backend. Sound-volume preferences are stored locally in the browser. Run results are temporary and are not saved as persistent records.
