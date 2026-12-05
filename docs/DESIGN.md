# Design direction

## Brief

Audience: professional League of Legends coaches making time-sensitive decisions during a Fearless series.

Primary job: make the next draft decision and the reason behind it legible without hiding the full series state.

## Tokens

- Ink: `#102b2d`
- Deep water: `#183f42`
- Canvas: `#edf1ed`
- Chalk: `#f8f7f2`
- Flame: `#e75b35`
- Brass: `#d3a938`
- Sky: `#4b9fb1`

Type: Barlow Condensed for compact tactical headings and Atkinson Hyperlegible for body copy and controls. Both are bundled under the SIL Open Font License rather than loaded from a third-party runtime.

## Layout

The desktop view is a three-pane coaching desk. A compact series rail anchors the left, the central draft spine is the hero, and a recommendation and evidence pane sits on the right. The central ribbon physically encodes the 20-step draft sequence; completed, active, and upcoming phases have different weight rather than decorative numbering.

```text
┌──────────────────────────────────────────────────────────────┐
│ Fifth Pick        BO3 · G2         Blue 0 — 0 Red          │
├───────────────┬──────────────────────────────────┬───────────┤
│ Series rail   │       20-step draft ribbon        │ Next call │
│ G1 exhausted  │  ban ban ban … pick pick pick …  │ Evidence  │
│ G2 active     │  role board and decision field   │ Notes     │
│ G3 pending    │                                  │           │
└───────────────┴──────────────────────────────────┴───────────┘
```

The page is left-aligned. Headings use strong condensed forms; body lines stay below 80 characters. The right pane narrows rather than colliding with the draft at tablet sizes. Mobile becomes one vertical flow: series state, active decision, draft spine, recommendations, notes.

## Principles

1. Spend visual boldness on the draft ribbon. Everything else is quiet and disciplined.
2. Use structure to carry meaning: each step has a side, phase, and state.
3. Recommendations explain evidence in plain language and never pretend to be certain.
4. Errors identify the exact rule and the next corrective action.
5. Keyboard use, focus visibility, reduced motion, and color contrast are product requirements.

## Review

The first direction avoided neon esports styling, generic rounded SaaS cards, Riot visual language, and a dashboard-of-equal-panels. The resulting identity is closer to a broadcast operations sheet and a coach's tactical binder: dense, legible, and specific to planning under a 30-second clock.
