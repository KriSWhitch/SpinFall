# Proposal

## Why

SpinFall is approaching a shareable release, but new players have no concise in-game reference for its objective, controls, combat rules, or enemy roles. The client-side game also has no public demo link, even though its architecture can support static hosting without a paid game server.

## What Changes

- Add a **Guide** entry to the main menu with concise rules, core mechanics, and controls.
- Add eight illustrated profiles: Swarmer, Tank, Splitter, Conductor, Phaser, Bastion, the Eclipse boss, and an Obelisk. Each profile shows its visual with its name underneath and a short role description beside it.
- Configure a static Next.js export and GitHub Actions deployment to GitHub Pages, including support for the repository's project-site path.
- Update the README to describe the guide, enemy roster, and published demo, following the existing portfolio-oriented structure.
- Keep gameplay client-side; do not add a backend, account system, or paid hosting dependency.

## Capabilities

### New Capabilities
- `player-guide`: The in-game guide's entry point, concise game instructions, and illustrated enemy profiles.

### Modified Capabilities
- `arena-runtime`: Add navigation from the main menu to and from the player guide without starting or advancing a run.

## Impact

- Affects main-menu presentation and navigation, new player-facing guide content, and static-hosting configuration.
- Updates `README.md`, `next.config.ts`, and a GitHub Actions workflow for Pages deployment.
- Requires static-build and deployed-route validation, including the project-site base path and browser-only game behavior.
