# Fifth Pick methodology

## Problem framing

Fearless Draft introduces a constraint that spans an entire series: every champion selected in an earlier game is unavailable later. Coaches therefore need two models at once. The first is the normal draft puzzle inside the current game. The second is the opportunity cost created for future games. Fifth Pick keeps both visible and treats a series record as the primary object rather than attaching a history sidebar to a single-draft tool.

## Rules engine

The product models the standard 20-step competitive draft order used for best-of-three and best-of-five play: two ban phases, two pick phases, and sides that swap between games. The engine rejects duplicate champions inside a game, exhausted champions from previous games, and actions that do not match the next side and phase. Validation is deterministic and covered by unit tests.

## Recommendation method

Recommendations are intentionally transparent rather than a black-box prediction. Each champion in the local reference set has one or more roles and descriptive traits such as engage, frontline, scaling, peel, dive, or poke. For an allied pick, candidates are scored from:

- whether they fill an open role;
- whether their traits cover gaps in the current composition;
- their broad competitive flexibility;
- whether their traits answer an opponent's current strength;
- penalties for low-fit or heavily contested choices in bans.

For a ban, the engine instead surfaces likely opponent targets based on role concentration and recurring champion use across the series. Every score is paired with the evidence that caused it. The interface labels these as decision support, not predictions.

## AI-assisted development

AI tools were used for requirements decomposition, implementation review, test generation, and debugging. Generated changes were inspected against the deterministic tests and manually exercised in the browser. The recommendation logic itself is inspectable TypeScript with no remote model call, so judges can audit how each suggestion is produced.

## Privacy and reliability

Series data is stored only in the browser's local storage until the user exports it. The app has no backend and no third-party analytics. Imported files are validated before replacing local state. The interface supports keyboard navigation, reduced motion, responsive layouts down to narrow mobile screens, and clear validation errors.
