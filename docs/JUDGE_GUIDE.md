# Judge guide

The live demo opens with a complete game one and a partially completed game two so the Fearless constraint is visible immediately.

## Two-minute test path

1. Confirm that the ten champions picked in game one appear in the Fearless pool and cannot be selected again.
2. Follow the active outline in the 20-step draft ribbon. It always identifies the next side, phase, and draft action.
3. Use **Five strong calls** to record the next pick. Each card explains role coverage, composition gaps, and enemy-draft interactions.
4. Open **Record red pick** or **Record blue pick** to search the remaining legal champion pool.
5. Add a coach note. It persists in this browser.
6. Use the undo control or `Ctrl+Z` to reverse the most recent draft action.
7. Export the series as JSON, then import that file to restore the exact record.
8. Choose a game winner, start the next game, and confirm that the sides swap while earlier picks remain exhausted.

## Keyboard and responsive behavior

- Press `/` to focus champion search.
- Use `Ctrl+Z` or `Cmd+Z` outside a text field to undo.
- At desktop width, the product is a three-pane coaching desk. Choose a narrower window to see the series rail and decision desk reflow below the draft.

## Privacy

Fifth Pick has no backend and sends no series data to a server. Local storage is used only to retain the current series in the browser.
