# Town rendering and memory

## December 16, 2026 · isolated Node measurements

Run `node scripts/memory.mjs` from web. Node 22.23.2, fresh process per scene, heap and ArrayBuffer delta after collection. The packed data is included in the retained figure. These numbers exclude browser and GPU costs and cannot be added to the measurements below.

| Occupied plots | Packed instance data | Retained model |
|---:|---:|---:|
| 440 | 2.73 MB | 31.6 MB |
| 1,328 | 10.95 MB | 42.2 MB |
| 2,792 | 23.77 MB | 58.0 MB |

## December 13, 2026 · M3 browser measurements

One surface per window opening and one joint surface per masonry wall reduced retained building data. These trials measured JavaScript and backing storage after collection, excluding total GPU memory. Recheck on current hardware before making performance claims.

| Scene | Before | After | Median rotation | p95 |
|---|---:|---:|---:|---:|
| Cathedral | 29.2 MB | 29.7 MB | 16.7 ms | 17.5 ms |
| Open space | 29.4 MB | 29.9 MB | 16.7 ms | 17.7 ms |
| 39-plot street | 37.9 MB | 38.1 MB | 16.7 ms | 18.1 ms |
| 312-plot district | 44.9 MB | 42.7 MB | 16.6 ms | 17.8 ms |
| 440 plots with traffic | 68.2 MB | 62.1 MB | 16.7 ms | 18.3 ms |
| 1,328 plots with traffic | 101.6 MB | 80.8 MB | 16.7 ms | 17.9 ms |
| 2,792 plots with traffic | 157.8 MB | 110.3 MB | 16.7 ms | 18.3 ms |

For the largest scene a house rebuild took 22 ms, a street 5 ms, serialization 7 ms and scene preparation 284 ms. Shops were included. Large concentrations of castles and universities were not tested.

## Earlier runs before the final pass

Build size changed from 3.219 MB (979 kB gzip) to 2.388 MB (833 kB) and then 2.413 MB (842 kB). These are historical download sizes.

Small scenes used 1280 × 850 at DPR 1. Median rotation was 16.7 ms throughout.

| Scene | p95 | Median frame triangles | Memory before → after |
|---|---:|---:|---:|
| Cathedral, 64 plots | 17.8 ms | 17,416 | 29.1 → 29.2 MB |
| Open space, 64 plots | 17.5 ms | 30,016 | 29.2 → 29.4 MB |
| Street, 36 residents | 18.3 ms | 73,320 | 42.5 → 37.9 MB |
| District, 288 residents | 17.9 ms | 227,832 | 49.4 → 44.9 MB |

Large scenes used 1440 × 900 at DPR 2 capped at 1.6. Median rotation was 16.7 ms.

| Plots | p95 | House | Street | Preparation | Memory |
|---:|---:|---:|---:|---:|---:|
| 440 | 17.8 ms | 6 ms | 3 ms | 197 ms | 68.2 MB |
| 1,328 | 18.6 ms | 14 ms | 4 ms | 256 ms | 101.6 MB |
| 2,792 | 17.9 ms | 22 ms | 5 ms | 323 ms | 157.8 MB |

Use [the hardware protocol](../CONTRIBUTING.md). For small scenes run `METAL=1 node scripts/profile.mjs`. See [quality tradeoffs](PERF.md) and [early Chromium tests](PERFORMANCE.md).
