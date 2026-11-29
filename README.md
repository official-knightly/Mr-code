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
bun cli/packages/cli/src/index.ts
bun --cwd cli/packages/desktop dev
```

The terminal command starts in this repository so it reads the checked-in local provider configuration. In the desktop app, open this repository as the project. Client dependencies must be installed before running offline.

## Build desktop installers

From the `cli` directory, build the local CLI and desktop app, then package the installer for the current operating system:

```powershell
bun run mr-code:build:desktop
bun run mr-code:pack:desktop
```

Artifacts are written to `cli/dist/desktop`. Windows produces an NSIS `.exe`, macOS produces `.dmg` and `.zip`, and Linux produces AppImage, `.deb`, and `.rpm` packages. These builds are unsigned.

## Android app

The Android APK is a local-network client for the responsive MR CODE app. It connects to the desktop's local MR CODE server; the Aegis model continues running on the desktop and is not bundled into the APK.

From the `cli` directory, start the model and expose the MR CODE server only to your private Wi-Fi network:

```powershell
bun run mr-code:pull
bun run mr-code:mobile-server
```

Find your desktop's private IPv4 address, connect your phone to the same Wi-Fi, install the Android APK, and enter `http://DESKTOP-LAN-IP:4096`. Do not forward this port to the public internet.

The APK and desktop installers are built by the `MR CODE builds` GitHub Actions workflow on the `app` branch. The Android artifact is a debug APK; a signed Play Store release requires a private signing key.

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
