# F1 Lap Duel web

This folder contains the Next.js App Router frontend.

From `web/`, run:

- `npm run dev` to start the local development server.
- `npm run lint` to run ESLint.
- `npm run typecheck` to type-check without emitting files.
- `npm test` to run the Vitest tests.
- `npm run build` to create a production build.

The current homepage is a placeholder. Its page markup is in `app/page.tsx`, with design tokens and responsive styles in `app/globals.css`.

`lib/contract.ts` is the website copy of the versioned duel schema. Keep it in sync with `pipeline/src/contract.ts`; `test/contract.test.ts` validates the generated file at `data/2024/monaco/duel/NOR-VER-Q.json` against it so drift fails a test.
