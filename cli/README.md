# Mr Code CLI

This workspace contains the Mr Code terminal client. Desktop releases are standalone command-line executables; the Android app remains a separate mobile release.

The CLI uses the repository's `opencode.json` configuration to connect to the local model service. Cloud model providers are disabled in this project configuration.

## Build and run locally

Install dependencies from this directory:

```powershell
bun install
```

Start the local model service and launch the terminal client:

```powershell
bun run mr-code:pull
bun run mr-code
```

Build a standalone terminal executable for the current desktop platform:

```powershell
bun run mr-code:build:cli
```

The standalone CLI build skips the browser GUI bundle. Android remains built separately from `mobile-android`.
