# Polkadot 2026 end-of-year report

The Polkadot 2026 end-of-year report by Parity Data: a single scroll-driven page built with React, Vite,
Tailwind and Framer Motion.

## Run it

```bash
pnpm install
pnpm dev          # http://localhost:5173
pnpm typecheck
pnpm build        # static site in dist/
pnpm preview
```

Use `pnpm` (the lockfile is `pnpm-lock.yaml`).

## Layout

```
app/                  the page that hosts the report: entry point, base styles, theme provider
src/                  the report
  Eoyr2026Page.tsx    the page
  content.ts          the text
  components/         sections, scenes and charts
  data/               the figures behind the charts and the text
  live/               values read from the chains when the page is opened
tailwind.preset.js    design tokens (colours, type scale, easing)
```

## Publishing

`pnpm build` writes a static site to `dist/` with relative asset URLs, so it can be served from any path or
from a DotNS name through an IPFS gateway.

## Licence

[MIT](LICENSE). It covers the code, text and data in this repository. The Polkadot and Parity names and logos
are trademarks and are not licensed by it. The report is provided for information only; its figures are as of
the dates it states.
