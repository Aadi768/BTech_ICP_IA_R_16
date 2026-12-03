# Load Test Report — Browser Overlay Detection Dashboard

> Record **real** load-test runs only. Never invent or extrapolate metrics.

## Test Environment
- **Date / Time:** TBD
- **Server Specs / Hosting:** TBD (e.g., local CPU/RAM or Render/Railway tier)
- **Database & Redis:** TBD (e.g., local Docker / MongoDB Atlas + Upstash Redis)
- **Script:** `server/loadtest/spawnClients.js`

## Target Parameters (PS 16)
- **Target Concurrent Connections:** up to 500 candidate Socket.IO clients (+ proctor subscribers)
- **Signal Batch Interval:** every 2.5–3.0 seconds per candidate
- **Heartbeat Interval:** every 10–15 seconds per candidate

## Recorded Runs
| Run # | Concurrent Clients | Event Rate (batches/s) | Avg Latency (ms) | p95 Latency (ms) | Error / Drop Rate | Server CPU (%) | Server Memory (MB) | Notes |
|---|---|---|---|---|---|---|---|---|
| 1 | TBD | TBD | TBD | TBD | TBD | TBD | TBD | Not run yet |

## Observations & Bottlenecks
- *To be recorded after running `server/loadtest/spawnClients.js`.*
