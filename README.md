# Fifth Pick

Fifth Pick is a browser-based Fearless Draft console for League of Legends coaches. It tracks a best-of-three or best-of-five series, enforces the game-one-to-game-five champion pool, records bans and picks in standard competitive order, and explains its next-pick recommendations.

The project was built for the Cloud9 x JetBrains: Sky's The Limit Hackathon 2026, League of Legends category.

[Live demo](https://kylosonic.github.io/fifth-pick/) · [95-second demo video](./docs/evidence/fifth-pick-demo.mp4) · [Judge guide](./docs/JUDGE_GUIDE.md) · [JetBrains workflow](./AI_SHOWCASE.md)

![Fifth Pick Fearless Draft console](./docs/evidence/video-frames/01-overview.png)

Submission copy and the complete project story are in
[SUBMISSION.md](./SUBMISSION.md).

## Why it exists

Fearless Draft changes how a series is coached. A champion used in game one can alter every later draft, yet most coaching tools are optimized for a single game. Fifth Pick keeps the whole series visible: the active draft, the shared exhausted pool, the opponent's previous choices, and the immediate decision in one place.

## Core workflow

1. Choose a best-of-three or best-of-five series.
2. Record bans and picks in the official phase order.
3. Review transparent recommendations grounded in open roles, damage mix, engage, frontline, scaling, and enemy tendencies.
4. Add private-in-browser coach notes.
5. Export the full series as a reviewable JSON record, or import it later.

All state stays in the browser. There is no account, backend, analytics service, or tracker integration.

## Run locally

```bash
npm install
npm run dev
```

Open the URL printed by Vite.

## Verify

```bash
npm test
npm run build
```

## Data and assets

Champion names are factual references. Fifth Pick does not include or reproduce Riot Games artwork, logos, splash art, icons, or fonts. All interface graphics are original CSS and inline SVG geometry. Fifth Pick is not endorsed by Riot Games and does not reflect the views or opinions of Riot Games or anyone officially involved in producing or managing Riot Games properties.

## License

MIT
