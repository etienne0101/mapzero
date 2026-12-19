# Plop Town Web

[Play online](https://plop.town/) · [Run locally](../README.md) · [Rendering](LANDSCAPES.md) · [Benchmarks](PERFORMANCES.md)

## Start and resume

Pick a region on the globe, select land to preview a site, then choose **Start camp**. If the spot is too cramped, nearby places with enough room appear in green. Tap one to preview it. The house tool is ready to use. New camps have enough wood and stone for thirty house blocks, a sawmill, a quarry and twelve dirt paths by default. Scroll or pinch for a closer view. **Reset view** restores the whole globe. **Next day** advances all camps together. You can build for as long as you like between days. The walking animation has a separate clock.

The browser autosaves after actions and every five minutes. Reopen the same site in the same browser profile to resume. Localhost, production, private windows and other devices have separate storage. Use **Settings → Export game (.json)** to keep a copy. Settings for game rules do not create a portable save.

Use **Open a save** on the start screen or in Settings to choose a previously exported Plop Town file. Only open trusted files. If you have camps, review the incoming day and names before confirming. The game initiates a backup download before replacing the local game. Keep a separate export if downloads are blocked. One camp opens directly. With several camps, choose one from the list. Camera and language are local preferences. Camps contain their terrain and can reopen without the globe. A storage warning means the latest changes may only be in memory. Export before leaving.

## Playing without the globe

Choose **Create custom terrain** or visit `/?local`. Pick a country, architectural style, terrain and coastline. Local styles appear first. The game uses a representative region in the selected country for climate. The landscape is fictional. Generated camps cannot use surveyed cross-camp routes.

If MapTiler rejects a key, reaches a quota or cannot load the initial style, generated terrain remains available. Retry later or open **Use my MapTiler key**. This option is also available in Settings on the custom terrain screen. Sign in on the [API keys page](https://cloud.maptiler.com/account/keys/), choose **New key**, restrict it to the playing origin and paste the public browser key. Never enter a service token. It stays in session storage and uses your own account quota. Forget it in Settings. The personal globe uses public vector and elevation tiles with a simplified style.

## Controls

| Gesture | Result |
|---|---|
| Left-click or drag | Build, add a compatible floor or draw |
| Short right-click | Remove one level or cancel a line |
| G or Alt/Option + click | Erase without refunding building materials |
| Ctrl/Cmd + Z, Ctrl/Cmd + Shift + Z | Undo or redo the last gesture including cost |
| Arrow keys, A/D, +/− | Move, rotate and zoom |
| 1 to 5 | Buildings, streets, shops, gardens and monuments |
| 6 to 8 | Agriculture, services and production |
| X, C, Q, T | Toggle street drawing, recenter, next district, territory |
| P, F | Pause movement or display traffic |
| Escape | Cancel selection, close an overlay or exit the workshop |

Drag to pan and right-drag to rotate. Hold Shift to pan during drawing. On touchscreens use one finger to move in exploration mode and two to zoom and rotate. Open the overflow menu for tools. Undo retains up to 60 gestures in the current day. Changing camps, advancing time, validating logistics, editing rules or reloading clears that history.

## Building and workshop

Try a house and a quarry, then advance two days for brickmaking. Production chains include timber, iron and gold. Houses expand capacity and schools accelerate growth. The first expansion normally takes 18 people across camps. Settings can change reserves, costs and prerequisites. A free prerequisite alone does not remove costs.

The workshop is a separate model. Select a plan and style, add or remove floors, compare garden or monument footprints, then use **Return to game** or Escape. In a real camp, changing architecture applies to the whole town.

Use **Gardens** for decks and natural spaces. **Agriculture** groups kitchen gardens, pastures and vines. Grapes count toward the food harvest. The existing climate map and treeline give a broad planting range. Parish churches and abbeys use a country-level architectural default. Unmapped sites and the settings override keep these choices open. The roof forms and market stalls are original interpretations of the existing regional palettes, with no new external assets.

Point-to-point streets can run diagonally. Use X for brush strokes and **Draw** for freehand construction. Select **Night** in Weather to follow evening visitors. A question mark above a guarded business explains how to shelter its entrance. The lane needs four consecutive street tiles with buildings on both sides and the business closing the end.

Matching plots share foundations and roofs. Try a 3 × 3 terrace and raise the perimeter to make a patio. A tall central column can become a turret. Use porch mode to draw through buildings. Sloping sites expose lower walls and entrances. Manors and castles become available at 500 local inhabitants. Universities develop galleries and a central dome.

[University](../screenshots/web/university.jpg) · [Manor](../screenshots/web/manor.jpg) · [Castle](../screenshots/web/castle.jpg) · [Porch](../screenshots/web/archway.jpg)

## Streets, trade and neighbourhoods

Choose a street profile and select an existing segment to restyle it. Cycle paths use one plot and cycle boulevards use two. Covered pedestrian galleries can cross bridges. Stairways follow suitable dry slopes. Choose a bridge material and check the preview before placing ramps. Gardens and monuments reserve their footprint and use staged resources.

Open the camp name to review construction, architecture and territory. The territory overlay shows the current boundary. Additional land follows the selected direction where terrain and neighbouring camps allow it. Deleting a camp also affects its links. Export first.

Roads, ports and post connect surveyed camps. Try two nearby Loire sites. Routes favour minor roads and tracks, avoid marked private roads and tunnels, and consider elevation. Nearby camps can establish natural paths and rowing crossings before roads exist. Ports support visitors and maritime deliveries. Traffic and flow overlays show activity around shops, schools and homes.

Use the district menu to locate events or compare housing, retail, tourism and centrality. Suggestions highlight plots without placing anything automatically. Hover over reserves for daily production, trade, construction and exports. Statistics cover housing, food, visitors and supply. Outside ships can bring materials, provisions and tourists.

[Market square](../screenshots/web/market-hall.jpg) · [Traffic](../screenshots/web/traffic-flow.jpg) · [Harbour](../screenshots/web/harbour-promenade.jpg) · [Winter](../screenshots/web/snowy-night.jpg)

## Landscape and data

Surveyed plots use a 12.5 m sampling grid. The default target is about 1 km² of usable land. Water, steep slopes and short crossings shape the territory. Heights and vegetation are interpolated or simulated. This is an artistic interpretation and unsuitable for cadastral use. See [landscapes and weather](LANDSCAPES.md). Sound starts muted. Turn up ambient sound in Weather for locally synthesized waves, walkers, hooves and shops.

Map data © MapTiler and OpenStreetMap contributors. For the default globe put the full style URL in VITE_MAPTILER_STYLE in web/.env.local. It must provide terrain_rgb and maptiler_planet_v4. Restrict browser keys by origin. The style is visible in network requests and built assets. Never commit a local build or credentials.

The region generator in scripts/regions.py simplifies [Natural Earth Admin 1](https://www.naturalearthdata.com/downloads/10m-cultural-vectors/10m-admin-1-states-provinces/) into public/regions.json. Boundaries and coastal assignments can be off by several kilometres. Regional palettes draw on sources including [Basse-Zorn](https://www.cc-basse-zorn.fr/FR/Decouvrir/Patrimoine-historique/Maisons-alsaciennes-traditionnelles.html) and [La Prairie](https://cpcq.gouv.qc.ca/app/uploads/2020/06/SP-LaPrairie-06032015.pdf#page=44). A generic style covers missing regions.

## Development and privacy

Run tests and [budget checks](../CONTRIBUTING.md) before submitting a change. Use `/?essai` for an isolated tab session. Production uses worker.js and the generated dist directory including _headers. Static hosting alone cannot deliver basic page counts. Once the repository has the CLOUDFLARE_API_TOKEN, CLOUDFLARE_ACCOUNT_ID and VITE_MAPTILER_STYLE secrets, every green push to main publishes the game through the deploy job in .github/workflows/web.yml. Without them, that job skips.

For a configured production game, basic page counts use a same-origin Cloudflare Worker. Each unlinked opening gets a fresh identifier and a coarse source. Players can turn off future counts in Settings. Players can copy a report. To configure [PostHog](https://posthog.com/docs/api/capture), set VITE_POSTHOG_TOKEN to the public project token and VITE_POSTHOG_REGION to eu or us, then rebuild. Explicit reports use bug_reported or feature_requested with message text, an independent random identifier, language and screen format.

Detailed gameplay measurement requires separate consent on the start screen or in Settings. Do Not Track, Global Privacy Control and trial sessions disable it. Withdrawal clears the random identifier and pending gameplay events. No session replay, automatic click recording, camp names, mail, coordinates or save files are collected. See the [PostHog guide](ANALYTICS.md) for the event contract, checks, dashboard queries and PostHog AI prompts.
