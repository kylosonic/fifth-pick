# Building Fifth Pick with WebStorm and an AI partner

## Starting point

The design brief was not "make another dashboard." It was a specific coaching problem: in a Fearless series, the expensive decision is often the champion you will not be allowed to use in game four or five. I wanted the active pick, the exhausted pool, the game history, and the recommendation evidence to remain visible together.

## How the work was split

Codex acted as an implementation partner for requirements decomposition, drafting the rules engine, generating tests, reviewing responsive UI behavior, and producing the reproducible demo-video pipeline. The work was not treated as trusted output: every rule was exercised, the interaction path was run in a browser, and the result was checked at desktop and mobile sizes.

WebStorm 2026.3 was the JetBrains project environment and final static-analysis gate. I opened the repository as a WebStorm project, used the IDE's TypeScript/CSS project model, and ran its offline inspection engine against the full repository. The inspection caught a small but useful set of implementation details: the draft-progress markup was not semantic, a generated CSS custom property lacked a fallback declaration, Node globals in the capture script needed an explicit import, and generated demo HTML needed language metadata.

Those findings became concrete edits. The game-progress indicator now uses the native `<progress>` element. Generated colors have a declared fallback. The demo generator explicitly imports Node's `process`. The screenshots and video can be regenerated from the same source instead of being manually fabricated.

## What the AI did not decide

The AI did not invent a player, claim access to private GRID data, or pretend a recommendation model was trained on proprietary match history. Fifth Pick's recommendation logic is deterministic and visible. It favors role coverage, missing composition traits, damage balance, enemy tendencies, and flexible draft pieces, then shows why a champion was surfaced. This makes the assistant useful to a coach without hiding uncertainty behind an opaque model.

The same principle shaped testing. The rules engine is entirely local, so it can be tested without a backend or API key. The suite verifies draft order, duplicate rejection, Fearless exhaustion, side swapping, undo behavior, recommendation availability, JSON round-tripping, and malformed imports.

## Result

WebStorm supplied the structured project environment and inspection pass; the AI partner accelerated implementation and test design; browser runs verified the actual result. The final product is a small, auditable TypeScript application that a coach can run without an account or server.
