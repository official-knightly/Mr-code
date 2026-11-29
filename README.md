<h1 align="center">Mr Code</h1>
<p align="center"><strong>A local-first coding assistant with a terminal, desktop app, and self-hosted model runtime.</strong></p>

Mr Code runs its model locally in Docker. The terminal and desktop app use the local OpenAI-compatible endpoint configured in [`opencode.json`](opencode.json). Built-in cloud model providers and model-catalog refresh are disabled; no hosted inference API is used. A Hugging Face token may be needed only to download a gated checkpoint.

## Install and run from GitHub

Mr Code is currently installed from this repository; it is not published as an npm, Homebrew, or Linux package. Install Bun 1.4.4 and Docker Desktop (or Docker Engine with Compose on Linux) first.

Install Bun using one of these commands:

```powershell
# Windows PowerShell
powershell -c "irm bun.sh/install.ps1 | iex"
```

```sh
# npm
npm install -g bun

# macOS with Homebrew
brew install oven-sh/bun/bun

# macOS or Linux
curl -fsSL https://bun.com/install | bash
```

Then clone the repository and install the client:

### Windows PowerShell

```powershell
git clone https://github.com/official-knightly/Mr-code.git
Set-Location .\Mr-code
# If required: $env:HF_TOKEN = "your-hugging-face-token"
Set-Location .\cli
bun install
bun run mr-code:pull
bun run mr-code
```

### macOS and Linux

```bash
git clone https://github.com/official-knightly/Mr-code.git
cd Mr-code/cli
# If required: export HF_TOKEN="your-hugging-face-token"
bun install
bun run mr-code:pull
bun run mr-code
```

`mr-code:pull` builds and starts the local model service; its first run downloads the checkpoint. Once it is running, `mr-code` starts the terminal client. Run `bun run dev:desktop` from `cli` to open the desktop GUI instead. Never commit or share your Hugging Face token.

## Run the local model

Install Docker Desktop, then from this repository directory run:

```powershell
docker compose up --build -d
docker compose logs -f mr-code-model
```

The first start downloads the model checkpoint and may take a while. By default the runtime uses `Aegis/Aegis-7B-Chat` in CPU mode. This checkpoint may require Hugging Face access. Set `HF_TOKEN` in your PowerShell session if the model is private; never commit your token. To use a different compatible Hugging Face model, set `MR_CODE_CHECKPOINT_PATH` before starting Compose:

```powershell
$env:HF_TOKEN="your-hugging-face-token"
$env:MR_CODE_CHECKPOINT_PATH="organization/model-name"
docker compose up --build -d
```

The model endpoint is available only on this computer at `http://127.0.0.1:8000/v1`. The checked-in `opencode.json` selects it as the default provider/model for this project. Open this repository as the workspace in the terminal or desktop client. To stop the model container:

```powershell
docker compose down
```

After the checkpoint is cached in the Docker volume, run with Hugging Face/Transformers offline mode:

```powershell
$env:MR_CODE_OFFLINE="1"
docker compose up -d --force-recreate
```

The first model download requires internet. Subsequent inference uses the cached model and the loopback-only endpoint. If you did not change the default checkpoint, you can omit the `MR_CODE_CHECKPOINT_PATH` assignment.

## Run the terminal and desktop clients

Install Bun 1.4.4, then install the client dependencies once:

```powershell
Set-Location cli
bun install
Set-Location ..
```

From the repository root, start the terminal client or desktop app:

```powershell
bun cli/packages/cli/src/index.ts mini
bun --cwd cli/packages/desktop dev
```

The terminal command starts in this repository so it reads the checked-in local provider configuration. In the desktop app, open this repository as the project. Client dependencies must be installed before running offline.

From the `cli` directory, Bun shortcuts are also available:

```powershell
Set-Location cli
bun run mr-code:pull
bun run mr-code
```

After the model has been downloaded, set `$env:MR_CODE_OFFLINE="1"` and run `bun run mr-code:offline`. Use `bun run mr-code:stop` to stop the local model container.

The model is loaded from the configured checkpoint at runtime; training data or scripts do not mean the model has already been trained.

## Model development

Training, evaluation, tokenizer utilities, and example workflows are retained for developing compatible local checkpoints.

### Prepare training data

The seed instruction dataset is located at [training/aegis_seed.jsonl](training/aegis_seed.jsonl). It is a small starter dataset for pipeline checks and early experiments, not a complete pretraining corpus.

Validate the dataset:

```bash
python training/validate_dataset.py training/aegis_seed.jsonl
```

### Fine-tune a local model checkpoint

Install the training dependencies:

```bash
pip install -r training/requirements.txt
```

Set the paths to a compatible local causal-language-model checkpoint and the training dataset, then run the training script.

Linux/macOS:

```bash
export AEGIS_BASE_MODEL=/path/to/local/model
export AEGIS_TRAIN_FILE=training/aegis_seed.jsonl
python training/train.py
```

Windows PowerShell:

```powershell
$env:AEGIS_BASE_MODEL="D:\models\base-model"
$env:AEGIS_TRAIN_FILE="training/aegis_seed.jsonl"
python training/train.py
```

The training workflow requires a compatible local checkpoint and suitable compute resources. Training quality depends on the size, quality, diversity, and licensing of the data, as well as the model and hardware configuration. Review dataset sources and permissions before use.

## Project principles

- Build useful capabilities through measurable development and evaluation.
- Be transparent about what has and has not been trained or tested.
- Use properly licensed datasets and respect third-party notices.
- Keep model behavior reliable, understandable, and safe.
- Improve the project incrementally without claiming unsupported capabilities.

## License

Original model-project contributions are covered by the Apache License 2.0 notice in [LICENSE.AEGIS](LICENSE.AEGIS). This repository also contains third-party components; their applicable copyright, attribution, and license terms remain in force. See [LICENSE](LICENSE) and [NOTICE](NOTICE).


## Cloudflare API gateway (own Mr Code model)

The Cloudflare Worker in `cloudflare-api/` exposes an authenticated public API while forwarding inference requests to **your own** Mr Code Python model server. It does not host, replace, or modify model weights.

### Configure Cloudflare

1. Create a Cloudflare API token with permission to deploy Workers, and add these GitHub Actions repository secrets:
   - `CLOUDFLARE_API_TOKEN`
   - `CLOUDFLARE_ACCOUNT_ID`
2. In the Cloudflare dashboard, open Workers & Pages → `mr-code-api` → Settings → Variables and Secrets. Add these as **secrets**:
   - `MR_CODE_API_KEY`: a long random client key.
   - `MR_CODE_BACKEND_URL`: the HTTPS origin of your own reachable inference server, for example `https://your-inference-host.example` (no `/v1` suffix).
   - `MR_CODE_BACKEND_AUTH` (optional): only if the Python backend was started with BasicAuth; value must be `Basic <base64(username:password)>`.
3. Push changes under `cloudflare-api/` to `main`, or manually run the Deploy Mr Code API workflow.

The Worker API endpoints are `GET /healthz`, `GET /v1/models`, and `POST /v1/chat/completions`. Send `Authorization: Bearer YOUR_API_KEY` (or `X-API-Key`) from the client. Streaming response bodies are passed through.

**Important:** the inference server must be running on a public HTTPS endpoint reachable by Cloudflare. Do not expose an unauthenticated model server to the internet. Keep its backend credentials and the client API key in Cloudflare Secrets, never in Git.
