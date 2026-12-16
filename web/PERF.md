# Camp performance on December 13, 2026

MacBook Air M3, 24 GB, Chrome ANGLE Metal, 1440 × 900, Retina DPR 2 capped at 1.6. Synthetic towns included homes, workshops, Roman roads, a garden and a cathedral. The globe was excluded.

Full-screen multisample copies, full town rebuilds for single edits, route recomputation while drawing and exhaustive picking made rotation and editing expensive. Caching, local updates and simplified picking produced these historical results.

| Metric | Before | After |
|---|---:|---:|
| Median rotation with traffic | 28–32 ms | 16.7 ms |
| Frames above 20 ms per 80 | 54–75 | 0–1 |
| Rotation under competing 46% CPU load, three trials | 35 / 55 / 39 ms | 31 / 19 / 22 ms |
| Walkers with fixed camera | 30 fps | 60 fps with 30 fps fallback |
| Building edit at 440 / 1,330 / 2,800 plots | 53 / 176 / 358 ms | 17 / 22 / 36 ms |
| Building edit at 4,800 / 8,800 plots | unmeasured | 53 / 96 ms |
| Street edit at 2,800 plots | 71 ms | 11 ms |
| Hover per event | 4.8 ms | 0.7 ms |
| Initial scene | 650–790 ms | 400–670 ms |

## Quality experiments

| Setting | 2,800 plots | 8,800 plots |
|---|---|---|
| DPR 1.6, 1024 shadows | 60 fps at idle | 17.2 ms median, 24–32 slow frames per 80 |
| Cached 2048 shadows | unchanged | unchanged |
| Native DPR 2 | 25 ms, 76/80 slow | 23 ms, 67/80 slow |
| DPR 2 and soft 2048 shadows | 35 ms | 36 ms |
| Recompute shadows each frame | 22 ms | 27 ms, 78/80 slow |
| 512 characters | 44/150 slow | 65–75/150 slow |
| 128 characters at 60 fps | 0/150 slow | 0/150 slow |

Keep cached shadows, adaptive resolution and bounded characters. See [later measurements](PERFORMANCES.md) and the [hardware protocol](../CONTRIBUTING.md). To extend the stress test, use SIZES=6x8,18x24,36x40 with scripts/heavy.mjs.
