# Plop Town release checklist

## GitHub profile

- **Description** A laid-back city builder for map lovers. Free and open source. Build on real terrain in your browser with Three.js and MapLibre.
- **Repository** https://github.com/etienne0101/plop.town
- **Website** https://plop.town/
- **Social preview** web/public/plop-town-harbour.jpg
- **Topics** city-builder, city-building-game, casual-game, cozy-game, sandbox-game, browser-game, webgl, threejs, maplibre, openstreetmap, procedural-generation, geography, javascript, open-source-game

## Website

1. Confirm that main contains the license and the corresponding source for the deployed build. Keep the source link in the game accessible. Preserve third-party notices.
2. Check existing DNS and mail records, DNSSEC status and the MapTiler allowed origins before switching to plop.town. Keep the original workers.dev address available for players to export their local saves.
3. Run the checks in CONTRIBUTING.md. Verify the root, the project page and both guides return HTML with HTTP 200 and a missing page returns 404. Test the public image URL signed out.
4. Verify ownership in Google Search Console and Bing Webmaster Tools, then submit https://plop.town/sitemap.xml. Inspect the four URLs and check the reported canonical URLs before evaluating impressions and clicks.
