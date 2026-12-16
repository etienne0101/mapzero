# Early Chromium rendering tests

Historical development build, 1280 × 900 at DPR 1. A 21 × 21 district with 441 occupied plots, 750 inhabitants, three-storey homes, restaurants and Roman roads. HTTPS was blocked to isolate the camp from remote tiles and the globe.

| Metric | Before | Intermediate | Last two trials |
|---|---:|---:|---:|
| Fixed camera callbacks | 50 Hz | 18–55 Hz | 60 / 60 Hz |
| Close movement | 19 Hz | 21–45 Hz | 60 / 60 Hz |
| Overview movement | 37 Hz | 35–60 Hz | 60 / 60 Hz |
| Time to visible canvas | 2.26 s | 2.24–3.61 s | 1.27 / 0.65 s |
| Reported JavaScript memory | 81 MB | 68–81 MB | 68 / 77 MB |

Each window covered 65 callbacks. Camera position and adaptive settings varied. Callbacks cannot prove displayed frame rate. The last trials reached roughly 18 ms p95 but main-thread stalls still reached 334–769 ms. Close motion used about 300 draws and 491,000 triangles per callback versus 4 draws and 41,000 triangles when still. Retain colour and depth caching.

At that time the compressed build weighed about 588 kB, including 354 kB of main JavaScript, 212 kB of deferred village code, 17 kB of CSS and 3 kB for the workshop. See [later results](PERFORMANCES.md).

## Weather and cycling

Night rain added one fixed-camera draw, from four to five. Rotation and motion trials measured 60 Hz and p95 of 18–19 ms. One camp entry took 5.15 s. Precipitation used 1,200 GPU points and 5% snow steps preserved the scene cache. Emissive windows avoided individual lights. Bikes, trailers and carts shared character geometry batches.

With Vite on port 5180 run `node scripts/benchmark.mjs` in web. Playwright and Chromium are separate tools. PLAYWRIGHT_MODULE may point to an external installation. Use the [current checks](../CONTRIBUTING.md) for new work.
