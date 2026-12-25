# AudioQ Documentation

## Quick Links

- **Live Documentation**: [Docs](https://tonycarpenter21.github.io/audio-queue-docs/)
- **Live Demo**: [Demo](https://tonycarpenter21.github.io/audio-queue-demo/queue-management)
- **NPM Package**: [NPM Package](https://www.npmjs.com/package/audioq)

## Installation

```bash
npm install
```

Use npm: the versions in `package-lock.json` and the `overrides` in `package.json` (patched
versions of build-tool packages) are npm's, and yarn reads neither.

## Local Development

```bash
npm start
```

This command starts a local development server and opens up a browser window. Most changes are reflected live without having to restart the server.

## Checks

`npm run validate` checks spelling, type-checks every code example against audioq's types, and
builds the site. With a built checkout of the library next to this one:

**Linux/Mac:**
```bash
AUDIOQ_DIR=../audioq npm run validate
```

**Windows PowerShell:**
```powershell
$env:AUDIOQ_DIR="../audioq"; npm run validate
```

## Build

```bash
npm run build
```

This command generates static content into the `build` directory and can be served using any static contents hosting service. It also writes `llms.txt` and `llms-full.txt` from the pages.

## Deployment

### Option 1: Using SSH

**Linux/Mac:**
```bash
USE_SSH=true npm run deploy
```

**Windows PowerShell:**
```powershell
$env:USE_SSH="true"; npm run deploy
```

### Option 2: Using GitHub Username

**Linux/Mac:**
```bash
GIT_USER=<Your GitHub username> npm run deploy
```

**Windows PowerShell:**
```powershell
$env:GIT_USER="<Your GitHub username>"; npm run deploy
```

**Windows CMD:**
```cmd
set GIT_USER=<Your GitHub username> && npm run deploy
```

If you are using GitHub pages for hosting, this command is a convenient way to build the website and push to the `gh-pages` branch.
