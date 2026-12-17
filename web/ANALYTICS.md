# Plop Town analytics

The production game counts one page view per opening by default. Settings can disable future page counts independently of detailed gameplay. Trial mode, Do Not Track, Global Privacy Control and missing configuration disable both. Guides and About pages do not send these events.

For an opening without saved gameplay consent the browser sends a bodyless same-origin POST to `/_audience`. It omits cookies and sends only the origin as the referrer and an allowlisted source category. Cloudflare handles the connection. The Worker creates a new [PostHog batch](https://posthog.com/docs/api/capture) with a fixed game URL, source category, fresh IDs for this opening alone, disabled profiles and geolocation, and placeholder IP headers. It never forwards the original request. A failed relay cannot trigger a direct fallback. No storage is written for this count. Turning off future views stores only `mapzero.audience=off`.

For previously consented players, the single page view is part of the detailed batch instead. Opting in during a visit starts gameplay events without sending another page view or linking the basic one. The browser contacts PostHog directly for opted-in details and separately submitted feedback. Direct connections expose the network address to the recipient even with GeoIP disabled.

## Deployment

Deploy from web with wrangler.jsonc, the matching production Vite build, and Worker variables POSTHOG_TOKEN and POSTHOG_REGION matching the public browser project token and region. Never commit the values. Keep the assets binding and Worker routing together. Verify the root HTML, a lazy asset, a missing path and the relay. The relay returns 204 for accepted or suppressed events, 502 for upstream failures and 503 for missing configuration. An HTTP success does not establish ingestion.

## Reading the counts

Use **page views** for reach. Each basic view gets a different ID, including reloads. Unique visitors, sessions, bounce and retention across both populations are unreliable. Use game_opened for opted-in browsers. Keep reports for each measurement mode separate. The entry_source property groups known domains and approved utm_source labels. Direct includes missing referrers. The normalized referring domain can reflect a campaign label. No raw query, referrer path, campaign text or identifier is accepted.

```sql
SELECT properties.measurement AS mode, properties.entry_source AS source, count() AS opens
FROM events
WHERE timestamp >= now() - INTERVAL 24 HOUR AND event = '$pageview'
  AND properties.app = 'plop.town' AND properties.environment = 'production'
GROUP BY mode, source ORDER BY opens DESC
```

## Gameplay configuration

Use the public project token and its region as described in [the web guide](README.md). Never put a personal API key in Vite.

## What the numbers mean

Filter on `app = plop.town` and `environment = production`. Detailed gameplay in schema version 2 uses a random browser ID in the legacy `mapzero.metrics` storage entry. It survives reloads until withdrawal. Different browsers, cleared storage and renewed consent can each create new IDs. The measured population is self-selected. These figures cannot establish total traffic or the share of players who declined.

A measured visit starts at page load with saved consent or when consent is given. Earlier actions are discarded. Each page instance gets its own [PostHog session](https://posthog.com/docs/data/sessions) with a UUIDv7 in `$session_id` and the legacy `session_id`. The next action after 30 minutes of inactivity or 24 hours starts a fresh session. Reloads and tabs are separate sessions. Language and compact/wide layout describe the page at load.

| Event | Interpretation |
| --- | --- |
| metrics_enabled, game_opened | New consent and measured opening respectively. Returning means at least one camp exists when measurement begins. |
| $pageview | One production page view per eligible document. Basic or consented, with a normalized source. |
| custom_terrain_selected, terrain_preview | A switch from the globe to the generator, then a terrain result (ok or blocked). Generated terrain is evaluated on creation. |
| camp_founded, camp_entered | A camp was added, then its view initialized. Entry includes terrain, source and load_ms through view setup. This excludes first paint. |
| first_build | First successful non-removal edit per session. elapsed_ms starts at session creation and includes idle time. |
| build_action | Sum count by tool, mode and result. One callback can cover several plots. A drag can emit several callbacks. A partial placement counts as successful when it changed a plot. No hover events. |
| day_advanced | Day, camp count and population after a player advances time. |
| undo, redo, architecture_changed, weather_changed | Successful history actions, style selection and weather selection. |
| workshop_opened, stats_opened, logistics_opened, camp_expanded, camp_removed | Use of optional tools and changes to camps. |
| save_exported, save_imported, save_import_failed, save_failed | Download requested (including automatic backups), replacement persisted, failed import (invalid or storage), failed autosave. |
| atlas_failed | Fallback caused by authorization, quota or availability. Manual offline selection is separate. |
| $exception | [Error tracking](https://posthog.com/docs/error-tracking/issues-and-exceptions) by broad type and source, once per combination per session. No raw exception text, URLs or stacks. |
| bug_reported, feature_requested | Explicit free text only. Each submission has a fresh ID and no session. Exclude from gameplay and AI analysis. |

Batches flush at 24 events, 20 seconds, page hiding or exit. One retry after five seconds reuses the original [event UUIDs](https://posthog.com/docs/data/events) for transient failures. Delivery is best effort. Closing the page, offline play, blocking requests or exceeding four pending batches can lose events. No disk queue, cookies, person profile processing or GeoIP enrichment.

## Verification

Run `npm test` from web. For an isolated browser check, start Vite in one terminal and run the second command in another with Playwright and Chromium available. Set PLAYWRIGHT_MODULE to an external installation if needed. The script intercepts analytics locally.

```sh
VITE_MAPTILER_STYLE=https://example.invalid/style.json VITE_POSTHOG_TOKEN=phc_example VITE_POSTHOG_REGION=us npm run dev -- --port 5180 --strictPort
node scripts/insights.mjs
```

After deployment, verify the correct project and region in PostHog. Check Activity for a consenting session with schema_version 2, one game_opened and a consistent $session_id. An accepted HTTP request alone does not establish ingestion. Exclude plop_ingestion_check, a synthetic connectivity probe. Use the same date range and project filters on every chart.

## Four dashboard queries

Use the PostHog SQL editor. Keep the dashboard private to the project. Empty results before rollout or consent are expected.

### Daily measured browsers by layout

```sql
SELECT toDate(timestamp) AS day, properties.layout AS layout, uniqExact(distinct_id) AS browsers
FROM events
WHERE timestamp >= now() - INTERVAL 30 DAY
  AND properties.app = 'plop.town' AND properties.environment = 'production'
  AND event = 'game_opened'
GROUP BY day, layout ORDER BY day, layout
```

### First camp to first day

Count each session once. In a session starting without camps, the first successful edit requires a camp. Use the last day advance to allow players to advance before they first build.

```sql
SELECT count() AS opened,
       countIf(founded >= opened_at) AS first_camp,
       countIf(founded >= opened_at AND built >= founded) AS first_edit,
       countIf(founded >= opened_at AND built >= founded AND advanced >= built) AS next_day
FROM (
    SELECT properties.$session_id AS sid,
           minIf(timestamp, event = 'game_opened' AND properties.returning = false) AS opened_at,
           minIf(timestamp, event = 'camp_founded') AS founded,
           minIf(timestamp, event = 'first_build') AS built,
           maxIf(timestamp, event = 'day_advanced') AS advanced
    FROM events
    WHERE timestamp >= now() - INTERVAL 30 DAY
      AND properties.app = 'plop.town' AND properties.environment = 'production'
      AND event IN ('game_opened','camp_founded','first_build','day_advanced')
      AND properties.$session_id IS NOT NULL
    GROUP BY sid
    HAVING countIf(event = 'game_opened' AND properties.returning = false) > 0
)
```

### Blocked attempts by tool

```sql
SELECT properties.tool AS tool, sum(toInt64(properties.count)) AS attempts,
       round(100 * sumIf(toInt64(properties.count), properties.result = 'blocked')
             / nullIf(sum(toInt64(properties.count)), 0), 1) AS blocked_pct
FROM events
WHERE timestamp >= now() - INTERVAL 30 DAY
  AND properties.app = 'plop.town' AND properties.environment = 'production'
  AND event = 'build_action'
GROUP BY tool ORDER BY attempts DESC
```

### Daily reliability

```sql
SELECT toDate(timestamp) AS day, event, count() AS reports,
       uniqExact(properties.$session_id) AS affected_sessions
FROM events
WHERE timestamp >= now() - INTERVAL 30 DAY
  AND properties.app = 'plop.town' AND properties.environment = 'production'
  AND event IN ('save_failed','atlas_failed','$exception')
GROUP BY day, event ORDER BY day, event
```

## PostHog AI

Use [PostHog AI](https://posthog.com/docs/posthog-ai) for aggregate analysis. No AI SDK or player prompt is needed in the game. Start with this scope and one question at a time.

> Read only. Use aggregate events for app = plop.town, environment = production and schema_version = 2. Exclude feedback and diagnostics. Show denominators, dates and the query. Distinguish missing data from zero conversions. Never retrieve message text or list individual IDs.

- Over the last 30 days, where is the largest drop in the first-camp funnel above? Compare compact and wide layouts and report median elapsed_ms at first_build.
- Which tools have the highest blocked share among tools with at least 50 attempts? Sum build_action.count and separate free and grid modes.
- Compare the last two complete weeks. What fraction of measured sessions had atlas_failed, save_failed or $exception? For atlas failures, show the breakdown by reason and how often a generated camp was subsequently founded.
