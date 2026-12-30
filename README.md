# Kubexplained

Interactive, animated Kubernetes lessons for beginners. Static site: Vite + TypeScript + Svelte 5.
Source of truth for every lesson is the official Kubernetes docs (each lesson links its page).

## Commands

| | |
|---|---|
| `npm run dev` | Dev server with hot reload |
| `npm run build` | Production build into `dist/` |
| `npm run preview` | Serve `dist/` **with the same security headers Vercel sends** |
| `npm run check` | Type-check TS and Svelte |
| `npm test` | Validate all lesson data (Vitest, `tests/`) |
| `npm run test:e2e` | Browser smoke tests (Playwright, `e2e/`) against the production build. Locally, set `PW_CHANNEL=msedge` to use the installed Edge; otherwise run `npx playwright install chromium` once |

Add `?dev` to the URL to preview the paused Practice mode.

## Lesson formats

| `format` | Good for | Example |
|---|---|---|
| `steps` | A guided story on the cluster diagram, with an optional Practice quiz | `01-cluster-anatomy.ts` |
| `explorer` | A set of things to click, each with its own detail (controllers, components) | `02-controllers.ts` |
| `document` | A read-only file whose parts you click to understand (a manifest) | `03-manifest-anatomy.ts` |

## Adding a lesson

1. Create `src/lessons/NN-name.ts` exporting a lesson in one of the formats above.
2. Register it in `src/lessons/index.ts` (`lessons` array, and its place in the `levels` outline: level, then track).
3. `npm test` checks it automatically: valid element ids, one correct answer per question, markup rules.

Lesson text uses inline markup, never HTML: `**bold**` `*italic*` `` `code` `` and terminal colours
`{good|..}` `{bad|..}` `{mark|..}` `{dim|..}`. It renders to elements, so content cannot inject markup.

## Security notes

- `vercel.json` is the single source of truth for response headers (strict CSP, `nosniff`, no-referrer,
  `frame-ancestors 'none'`, ...). `npm run preview` serves the same headers locally.
- No backend, no accounts, no third-party scripts or fonts. The only stored data is theme and progress in
  `localStorage`, validated on read.
- `.npmrc` pins the public registry, exact versions and `ignore-scripts`. Keep `package-lock.json` committed
  and run `npm audit` before releases.

`legacy/` holds the first vanilla-JS prototype for reference. It is not part of the build and can be deleted.

## Contributing

Issues and suggestions are welcome; pull requests are not accepted. See [CONTRIBUTING.md](CONTRIBUTING.md)
and [SECURITY.md](SECURITY.md). Licensed under [MIT](LICENSE).
