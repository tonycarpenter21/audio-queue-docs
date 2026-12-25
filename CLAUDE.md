# audio-queue-docs: notes for coding agents

The Docusaurus docs site for audioq. The library lives in `../audioq`; read its `CLAUDE.md` for
the architecture, conventions and iOS facts.

## Commands

Use npm (yarn reads neither `package-lock.json` nor the `overrides`).

```bash
AUDIOQ_DIR=../audioq npm run validate   # spelling, knip (warning), examples, sidebar, typecheck, build
npm run check                            # type-checks every example against audioq's types
npm run llms                             # writes static/llms.txt and llms-full.txt and checks them
```

- Every ` ```ts `, ` ```tsx `, ` ```js `, ` ```jsx ` and ` ```svelte ` block must compile against
  audioq (`npm run check`); function shapes go in ` ```ts signature ` blocks. An example with a
  top-level `export` is compiled as written, imports included; any other is compiled as a snippet
  with every audioq export (and React's hooks, in tsx) in scope. Vue and Solid are not installed:
  `scripts/check-docs.mjs` declares the few functions the examples use from them.
- New pages must be added to `sidebars.ts`, with a `title` and a `description` in their front
  matter (`llms.txt` lists both).
- `llms.txt` and `llms-full.txt` are generated (`scripts/build-llms.mjs`) by the `llms-files`
  plugin in `docusaurus.config.ts` for every build, deploy and dev server. The plugin then checks
  the build output (`scripts/check-llms.mjs`) and fails the build when a file or a page is missing.
- Text files are LF in the repository and in checkouts (`.gitattributes`); the scripts read CRLF
  checkouts too (`readText` in `scripts/docs-files.mjs`).
- US English (cspell). Describe behavior, not history; no hard-coded counts.
- Deploy: `GIT_USER=<github user> npm run deploy` (PowerShell: `$env:GIT_USER="<user>"; npm run deploy`).

## Dependencies

- `overrides` in package.json pin patched versions of build-tool packages that Docusaurus still
  depends on in vulnerable versions. After upgrading Docusaurus, drop each override that its own
  dependencies have caught up with, and check `npm audit`, the build and `npm start`.
- `npm audit` still reports `domutils` (through cheerio, css-select, htmlparser2 and svgo), and
  that is accepted. The advisories are about slow or deeply recursive handling of crafted
  documents; here domutils only reads this site's own pages while the site is built, and none of
  it is in the published files. The patched versions (4.1 and later) dropped functions that
  css-select 4 and 5 call, so an override breaks cheerio and the error printer of
  html-webpack-plugin (`adapter.isTag is not a function`). Add the override, and drop this note,
  once those packages depend on domutils 4.
- cspell stays on 9.x.
- TypeScript stays on 6.x: `scripts/check-docs.mjs` uses the compiler API (`ts.createProgram`),
  which the `typescript` package does not have from 7.0 on, and `tsc` 7 rejects the `baseUrl` that
  `@docusaurus/tsconfig` sets.
