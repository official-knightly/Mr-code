# Mr Code client

This workspace contains the Mr Code terminal client and desktop GUI. Both are configured by the repository's `opencode.json` to use the local model endpoint; built-in cloud model providers are disabled.

For model setup, PowerShell commands, offline mode, and local-client usage, see the [project README](../README.md).

Install the client dependencies from this directory after cloning the repository:

```powershell
bun install
```

Then start the local model and terminal client:

```powershell
bun run mr-code:pull
bun run mr-code
```

To open the desktop GUI:

```powershell
bun run dev:desktop
```

The GUI and terminal client require the local model service to be running before sending prompts. The first model download requires network access; offline mode works after the checkpoint has been cached.
