# audio-queue-docs: notes for coding agents

The Docusaurus docs site for audioq. The library lives in `../audioq`; read its `CLAUDE.md` for
the architecture, conventions and iOS facts.

## Commands

```bash
AUDIOQ_DIR=../audioq npm run validate   # spelling, knip (warning), examples, sidebar, typecheck, build
npm run check                            # type-checks every ts example against audioq's types
```

- Every ` ```ts ` block must compile against audioq (`npm run check`); function shapes go in
  ` ```ts signature ` blocks. New pages must be added to `sidebars.ts`.
- `llms.txt` and `llms-full.txt` are generated at build (`scripts/build-llms.mjs`).
- US English (cspell). Describe behavior, not history; no hard-coded counts.
- Deploy: `GIT_USER=<github user> npm run deploy` (PowerShell: `$env:GIT_USER="<user>"; npm run deploy`).
- `overrides` in package.json pin patched versions of build-tool packages that Docusaurus still
  depends on in vulnerable versions. After upgrading Docusaurus, drop each override that its own
  dependencies have caught up with, and check `npm audit`, the build and `npm start`.
