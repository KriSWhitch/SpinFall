# Design

## Context

See `proposal.md` for the motivation and agreed scope. The main menu is coordinated by the game screen, while enemy and Eclipse visuals are rendered with procedural Canvas geometry. The app has static routes for `/` and `/test-arena`; its Next.js configuration currently enables Cache Components and Partial Prefetching, which the current static-export guide does not support. The existing README already has the core portfolio sections and needs release-specific information rather than a full rewrite.

## Goals / Non-Goals

**Goals:**

- Present the Guide as a separate main-menu destination without starting or advancing a run.
- Keep profile text short, accurate to existing game rules, and visually consistent with the arena.
- Publish a reproducible static build at the repository's GitHub Pages project path.
- Preserve the normal local Next.js development and production-server workflow.

**Non-Goals:**

- Add a server, accounts, remote persistence, or network-dependent gameplay.
- Change enemy behavior, game balance, or run progression.
- Add external image or audio assets, or create persistent run records.

## Decisions

### Keep Guide navigation at the application boundary

Represent Guide as a presentation state alongside the main menu, coordinated by the existing game-screen boundary. It does not initialize or advance the arena simulation. Closing it returns to the main menu, preserving any already-prepared run state.

This keeps presentation out of the game engine and avoids routing the in-game guide through a new Next.js route. A separate route was considered, but it would add static-route and navigation concerns without improving this small reference screen.

### Use concise static profile content and procedural previews

Present the six ordinary types and two Eclipse profiles as eight entries: Swarmer, Tank, Splitter, Conductor, Phaser, Bastion, Eclipse, and Obelisk. Explain only their defining role, using the existing enemy and Eclipse specifications as the source of truth. Render each entry with a procedural geometric preview rather than adding image assets or simulating an enemy instance.

On wide layouts, keep the preview and its name together with the role text beside them. On narrow layouts, stack the content while keeping the profile association clear. This follows the requested visual arrangement without requiring a second gameplay renderer or external assets.

Constrain the Guide container to the dynamic viewport height and scroll its content vertically when it overflows. Reuse the main-menu shell's accent scrollbar styling so the page remains navigable even though the document body itself is non-scrollable.

Keep the Back to Menu action full-width at the top of the Guide panel. Use sentence breaks instead of semicolons in Guide copy.

### Make the Pages build an explicit static-export mode

Keep the current local Next.js server build as the default. Enable `output: "export"` only for the GitHub Pages build, using a dedicated build environment flag. In that mode, disable Cache Components and Partial Prefetching, which are not supported for static exports, and set the case-sensitive project-site base path to `/SpinFall`, matching the repository name. Emit slash-terminated route directories so GitHub Pages can serve and refresh `/test-arena/` as a static route.

This avoids changing the existing `npm run build` / `npm run start` local workflow. A permanent static-only configuration was considered, but it would remove the current Node-hosted production workflow even for local use.

### Deploy only the exported static artifact

Use a GitHub Actions Pages workflow to install the locked dependencies, build with static-export mode, upload the generated `out` directory, and deploy it using GitHub Pages. Grant only the permissions required by the Pages deployment and run publication from the repository's default branch. No application server or separate hosting service is involved.

### Extend the existing README

Retain the current overview, highlights, controls, technology, local setup, validation, and repository map. Add the published URL after deployment succeeds, a concise roster summary, and clear static-hosting notes; do not describe an unpublished URL as live.

## Risks / Trade-offs

- **Static export could expose a request-time Next.js dependency not found during initial inspection** → Build with the Pages mode in CI and resolve any export errors before publishing.
- **The project-site prefix could break internal navigation or assets** → Test the home page and `/test-arena/` route, including direct refresh and case-sensitive asset paths, with the `/SpinFall` base path.
- **Repository Pages may not be enabled for Actions deployment** → Document the one-time repository Pages setting and make workflow failures visible instead of reporting a false successful publish.
- **Profile previews may drift from arena visuals** → Reuse the same palette and geometric identity where practical, and validate every profile against its in-arena counterpart.

## Migration Plan

1. Add the Guide presentation state and content without changing the existing run lifecycle.
2. Add the conditional static-export configuration and Pages workflow while preserving the default local build mode.
3. Validate both existing local build commands and the Pages export; verify root and nested static routes and game controls.
4. Enable Pages with the GitHub Actions source, wait for a successful deployment, and then add the live URL to the README.

If publication needs to be paused, disable the Pages workflow; the normal local Next.js build and game remain available.
