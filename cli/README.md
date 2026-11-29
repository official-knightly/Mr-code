# Mr Code CLI

A local terminal agent and browser chat app that connects directly to the Mr Aegis API already included in this repository.

## Requirements

- Node.js 20 or newer
- Mr Aegis running locally and serving `/v1/chat/completions` (default: `http://127.0.0.1:8000`)

This package does not install or call OpenAI, Anthropic, Gemini, Ollama, or another hosted model provider. The model request goes to your local Mr Aegis server.

## Run from this repository

```powershell
cd cli
npm install
node .\src\cli.js doctor
node .\src\cli.js
```

## Install the command globally

From this folder:

```powershell
npm install -g .
mr-code doctor
mr-code
```

## Commands

```text
mr-code                    Start interactive chat
mr-code ask "..."          Ask the local brain (no project tools)
mr-code plan "..."         Plan a task without editing files
mr-code build "..."        Agent mode: inspect, edit and run approved commands
mr-code debug "..."        Debug mode: inspect and run approved diagnostic commands
mr-code app                Start the local browser app
mr-code dev                Start the local browser app
mr-code doctor             Check the local Aegis API
mr-code --help             Show command help
```

## Configuration

| Variable | Default | Purpose |
| --- | --- | --- |
| `AEGIS_BASE_URL` | `http://127.0.0.1:8000` | Local Aegis API base URL |
| `AEGIS_MODEL` | `gpt-3.5-turbo` | Model identifier expected by the current API |
| `AEGIS_API_AUTH` | unset | Optional `username:password` for the API's Basic Auth middleware |
| `MR_CODE_PORT` | `4173` | Browser app port |
| `MR_CODE_HOST` | `127.0.0.1` | Browser app bind address |

The Aegis server's current API implementation returns its model card as `gpt-3.5-turbo`; this is an API compatibility label, not a request to an external GPT service.

## Safety

- Build/debug tools are restricted to the current working directory.
- File writes and shell commands require a separate confirmation in the terminal.
- The CLI does not run a command or modify a file just because the model requested it.
- Keep the browser app bound to localhost. Do not expose it to a public network.

## About the OpenCode reference

The upstream OpenCode CLI and app are large Bun workspaces with internal packages, server/client protocols, UI packages and provider-oriented integrations. Copying only `packages/cli` and `packages/app` would not produce a runnable standalone app. This folder is therefore a self-contained local adaptation of the CLI/app workflow, not a verbatim or complete vendor of those upstream packages. Provider integrations are deliberately not included.

OpenCode's upstream MIT license is included in `LICENSES/OPENCODE-MIT.txt` as a reference. No upstream OpenCode source files are vendored in this implementation.
