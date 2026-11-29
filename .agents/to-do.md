# To-do

- Wrapper pointer bump (Peter, 2026-11-29: "their own sessions, no store upload"): bump `web/` in `linguafusion-android` to the main commit with the TypeScript 7 and Oxlint merge (`eccc6be` or later), run the wrapper gates, commit and push; no store upload, no `npm run play -- release`. Handed to that repo's rc session on 2026-11-29; remove this entry once it reports the push.
- E2E flakiness under load: `installed app shell remains usable after going offline` and `all tabs render and the collection loads lazily` time out when the host load average is above about 25 (2026-11-29); consider longer per-test timeouts or `workers` capped in `playwright.config.ts`. Separate change.
