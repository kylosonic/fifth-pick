# Cloud9 x JetBrains submission copy

## Project name

Fifth Pick

## Tagline

The Fearless Draft coach that keeps the whole series visible.

## Elevator pitch

Fearless Draft changes the economics of a League of Legends series: one early
pick can remove the answer you need three games later. Fifth Pick gives coaches
one workspace for the active draft, the exhausted champion pool, prior-game
choices, and explainable next-pick recommendations.

## What it does

Fifth Pick supports best-of-three and best-of-five series with the standard
competitive draft order, side swapping, role and composition inference, and a
shared champion pool that carries across every game. Recommendations stay
transparent: the interface explains which role gaps, composition traits,
damage needs, enemy tendencies, and draft constraints influenced each choice.

Coaches can add private notes, undo a sequence, search the champion list, and
export the complete series to JSON for review. All state remains in the browser;
the app has no account system, analytics service, or tracker integration.

## How we built it

- TypeScript and Vite provide a small application with no backend dependency.
- A tested rules engine enforces draft order, duplicate prevention, Fearless
  exhaustion, series side swaps, undo behavior, and import validation.
- The recommendation layer is deterministic and explainable rather than an
  opaque model.
- The responsive CSS/SVG interface was exercised in desktop and mobile browsers.
- WebStorm 2026.3 supplied the project environment, TypeScript/CSS project
  model, and an offline inspection pass. The inspection findings were applied
  to the final source.
- A reproducible Playwright and FFmpeg pipeline generates the demo video from
  the real application.

## Challenges

The difficult part was modeling the full series rather than a single draft. A
champion has to remain visible as context while becoming unavailable for later
selections, and side swaps must not reset that accumulated history. The solution
keeps historical drafts and the exhausted pool as separate but synchronized
series state.

## Accomplishments

- A complete best-of-five Fearless Draft workflow in the browser.
- Source-grounded recommendations that explain why a champion appears.
- JSON import/export for coach review without collecting user data.
- Nine passing tests, a production build, a public live demo, responsive
  layouts, and a reproducible video pipeline.
- WebStorm offline inspections completed against the full project.

## What we learned

Coaching tools should make uncertainty explicit. A short recommendation with an
auditable reason is more useful than a large list of opaque suggestions.

## What's next

The next additions would be optional local champion-pool constraints, saved
JSON imports for a coaching staff, and richer post-series review annotations.

## Links

- Live demo: https://kylosonic.github.io/fifth-pick/
- Source: https://github.com/kylosonic/fifth-pick
- Demo video: `docs/evidence/fifth-pick-demo.mp4`
- Judge guide: `docs/JUDGE_GUIDE.md`
- JetBrains workflow: `AI_SHOWCASE.md`

## Built with

TypeScript, Vite, HTML, CSS, SVG, Vitest, Playwright, FFmpeg, WebStorm, and
JetBrains inspection tooling.
