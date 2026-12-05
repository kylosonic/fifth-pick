# JetBrains tool usage

Fifth Pick was opened and inspected with **WebStorm 2026.3.0.1**, build `WS-263.7307.348`, on Linux.

The WebStorm project model and inspection profile are committed in `.idea/` and `fifth-pick.iml`, as encouraged by the hackathon rules.

## Inspection run

The project was analyzed with WebStorm's offline inspection engine:

```bash
"$WEBSTORM_HOME/bin/inspect.sh" \
  "$PROJECT_DIR" \
  "Project Default" \
  "$PROJECT_DIR/.jetbrains-inspection-final" \
  -format json -v1
```

WebStorm detected the Node project, configured the project, scanned the draft engine and UI, and analyzed the codebase. Actionable findings were corrected in the source:

- replaced a non-semantic, parser-confusing game progress fragment with the native `<progress>` element;
- declared a fallback for the dynamically generated champion color custom property;
- added the Node `process` import to the demo capture script;
- added language metadata to generated demo HTML;
- simplified generated state attributes that the IDE's HTML fragment parser could not resolve.

The final inspection still reports CSS selectors that are assembled dynamically in TypeScript as unused. They are not dead styles; the inspection's static scanner does not see all class names produced by template strings. The production build and all deterministic tests pass.

## Verification commands

```bash
npm test
npm run build
```

At the time of the submission, the unit suite passes 9 tests and Vite produces a production bundle without TypeScript errors.
