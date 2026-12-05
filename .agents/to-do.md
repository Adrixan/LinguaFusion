# To-do

- E2E flakiness under load: `installed app shell remains usable after going offline` and `all tabs render and the collection loads lazily` time out when the host load average is above about 25 (2026-11-29); consider longer per-test timeouts or `workers` capped in `playwright.config.ts`. Separate change.
