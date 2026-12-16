# Plop Town

These instructions apply to people and coding agents across this repository. The main game lives in `web/`. The Godot prototype in `game/` is independent. Write repository documentation, issues, PRs, comments and new test descriptions in English. Keep both English and French available to players.

Use Plop Town as the display name, plop.town as the public domain and etienne0101/plop.town as the GitHub repository. Keep legacy storage keys compatible. Avoid em dashes in all project copy.

## Build for pleasure

A player should be able to spend ten minutes arranging a square, watch the rain, then come back months later without a penalty.

- Keep the game single-player, free and playable in a browser. No paywalls, paid advantages, mandatory accounts, compulsory leaderboards, wins or losses. Multiplayer is out of scope.
- Let the player advance time. Avoid daily chores, deadlines and penalties for being away. Keep saved camps and generated terrain playable when map services fail.
- Explain the interesting choice a new rule creates. Prefer a visible detail when it delivers the same pleasure. During rain, walkers could shelter under arcades without making players manage a moisture meter.
- Preserve free drawing, the workshop, undo and player settings. Preview terrain restrictions before placement and suggest a nearby alternative.
- Keep old saves working. Test migrations and import/export round trips. Never delete saves to fix incompatibilities.

## Give each place an identity

- Preserve the semi-realistic cartoon style. Check silhouettes from afar and materials, motion and street life up close, by day and night.
- Let water, slopes, climate and regional architecture inform design. Adapt foundations to slopes and roofs to climate. Avoid reducing a country to one style. Players can override the local default.
- For regional contributions, name the area, references, data sources and reuse rights. Distinguish observation from artistic interpretation. Provide a generic fallback and check another region.
- Prioritize believable animation. Vary timing, respect contact points and speed, and prevent abrupt appearances. Keep weather at the right depth. Auroras belong behind rooftops. Keep the pointer and previews legible.
- Reuse controls. Preserve keyboard and touch interaction, localize new UI and respect reduced motion for decorative effects.

## Protect responsiveness

- Measure before and after using [the contribution guide](CONTRIBUTING.md). Explain and fix reproducible regressions or request an explicit maintainer decision. Never raise a budget just to pass a PR.
- Bound visible animated objects. Reduce distant detail gradually, batch draws and share geometry and materials. Avoid per-frame allocations, synchronous GPU reads and whole-town work for a local edit.
- Pause invisible work. Release GPU resources, listeners and loops on scene changes. Scale back decorative effects first. Preserve simulation, controls and readability.
- Keep globe and town imports lazy. Assess the cost of dependencies and external services. Avoid per-frame network requests. Never commit keys, environment files, exported games or local builds.
- Run relevant checks and report missing coverage. CI cannot verify visual quality or real-device frame pacing.
