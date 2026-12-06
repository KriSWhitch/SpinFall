# Tasks

## 1. In-Game Guide

- [x] 1.1 Add a Guide action and return navigation at the main-menu presentation boundary; verify with focused tests that opening and closing Guide does not start or advance a run and preserves prepared run state.
- [x] 1.2 Add concise objective, mechanics, and controls content plus the six ordinary enemy profiles and separate Eclipse and Obelisk profiles; verify the eight names and behavior summaries against the specifications.
- [x] 1.3 Add procedural profile previews with the name beneath each visual and role text beside it; verify the associations, keyboard accessibility, readable desktop and phone layouts, vertical scrolling in short viewports, a full-width return button, and Guide copy without semicolons.

## 2. Static Export and GitHub Pages

- [x] 2.1 Add a conditional Pages build mode with the case-correct `/SpinFall` base path and static-export-compatible Next.js settings; verify local builds, exported route URLs, and case-sensitive asset paths.
- [x] 2.2 Add a GitHub Actions Pages workflow that publishes only the generated static export with the required deployment permissions; verify the workflow builds and uploads the expected `out` artifact.
- [ ] 2.3 Verify the deployed home and `/test-arena/` routes, direct refresh, asset loading, and client-side gameplay; confirm workflow failures are visible when Pages is not enabled.

## 3. README and Release Information

- [x] 3.1 Update the existing README with the Guide, concise enemy roles, and GitHub Pages hosting/build notes; verify the canonical repository paths, project-site URL, and documented local commands.
- [ ] 3.2 Add the live demo URL only after a successful Pages deployment; verify it opens the game at the repository project-site path.
