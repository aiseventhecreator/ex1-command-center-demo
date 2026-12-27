# EX1 Command Center

**Problem:** Projects spanning multiple steps can lose context after a failed or interrupted run, and progress can be reported before review is complete.

**Approach:** An original, browser-only mission queue with a deterministic event-replay engine. Nine fictional missions cover discovery, delivery, quality and resilience. Dependencies govern readiness; two tasks require explicit approval. Failed and interrupted runs return through retry, with fresh approval where required.

## Try it

[Launch the live demo](https://aiseventhecreator.github.io/ex1-command-center-demo/), or open `index.html` locally. Start M01 or M06, simulate an interruption, retry, and complete it. Follow the dependencies toward the final simulated release. Export the JSON checkpoint, reload, and restore if needed.

## Evidence

- 29 automated Node tests: dependency constraints, approval gates, failure and interruption recovery, attempt count, completed-state protection, replay, malformed checkpoints, event sequencing and capacity.
- Run: `node --test tests/engine.test.cjs`
- Live Chrome check: interruption, retry, approval revocation, reload persistence, invalid and valid checkpoint restore, and 9/9 simulated mission completion. Mobile and cross-browser testing not performed.
- No dependencies, API keys, external services or private production code.

## Design and limitations

`engine.js` holds the state machine; `app.js` renders the interface from accepted events. Local storage and JSON export preserve demo state. Restore validates event shape and legal transitions, not authenticity. A modified but internally legal checkpoint is not detectable. The 500-event limit bounds replay. Browser storage is not a reliable backup, and this is not a multi-user system or a real scheduler. All missions and actions are fictional. There is no real device control or automated deployment.

Part of Ryan Alexander Cole's [EX1 portfolio](https://aiseventhecreator.github.io/showcase.html).
