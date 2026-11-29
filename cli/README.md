# Mr Code Terminal

Mr Code is a terminal-first AI coding assistant. Desktop releases are standalone CLI/TUI executables; no Electron desktop GUI is built or shipped. The Android application remains a separate release.

## Install

**Windows PowerShell**
```powershell
irm https://raw.githubusercontent.com/official-knightly/Mr-code/app/install.ps1 | iex
```

**Linux x86_64 / Apple Silicon macOS**
```bash
curl -fsSL https://raw.githubusercontent.com/official-knightly/Mr-code/app/install.sh | bash
```

Then launch the existing terminal interface:

```bash
mr-code
```

Useful commands:

```bash
mr-code --help
mr-code models
mr-code upgrade
mr-code run "Explain this project"
```

## AI providers

The existing provider layer supports Anthropic Claude, OpenAI, Google Gemini, Mistral, OpenRouter, xAI, Groq, DeepSeek, Cerebras, Fireworks, Together AI, MiniMax, Moonshot, Z.AI, Azure, Amazon Bedrock, Cloudflare Workers AI, Vercel AI Gateway, and OpenAI-compatible custom endpoints. Local Aegis remains available as a model backend. Provider credentials and custom endpoints are configured through the built-in provider/authentication flow.

## Build from source

```bash
cd cli
bun install
cd packages/cli
bun run build --single --skip-web-ui
```

The standalone binary is written under `packages/cli/dist/` for the current platform. The terminal UI itself is unchanged; only the browser-based desktop UI bundle is omitted.
