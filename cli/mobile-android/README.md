# MR CODE for Android

The Android app is the mobile client for the **real MR CODE CLI server**. It opens the same responsive MR CODE workspace used by the desktop CLI; it is not a mock chat screen and it does not ship a second copy of the AI brain.

## Run MR CODE on your desktop

From the repository's `cli` directory:

```sh
bun install
bun run mr-code:mobile-server
```

The server listens on port `4096`. Keep it running while using the Android app.

For the interactive terminal experience, run the installed CLI from your project directory:

```sh
mr-code
```

Useful real CLI commands:

```sh
mr-code --help
mr-code .
mr-code --continue
mr-code run "Explain this project"
mr-code models
mr-code session list
```

The default `mr-code` command launches the interactive terminal UI. Prompts are sent to the configured model; agent tools run through the CLI server and return their actual results. It is not a scripted demo.

## Connect Android

1. Start the desktop MR CODE server using the command above.
2. Find the desktop's private LAN IPv4 address (for example, `192.168.1.20`).
3. Connect the phone and desktop to the same Wi-Fi network.
4. Install MR CODE Android and enter `http://DESKTOP-LAN-IP:4096`.

This branch's Android release version is **2.4.2**. The app saves the server address, restores WebView navigation state, supports file uploads and downloads, and requests camera/microphone permissions only when the interface asks for them. Navigation is restricted to the configured server origin.

## Connect the existing Aegis brain

Configure the Aegis provider in your existing MR CODE user config (merge this into the config; do not replace other settings), then select `aegis/Aegis-7B-Chat` in the model picker:

```json
{
  "provider": {
    "aegis": {
      "npm": "@ai-sdk/openai-compatible",
      "name": "Aegis (local)",
      "options": {
        "baseURL": "http://127.0.0.1:8000/v1",
        "apiKey": "local"
      },
      "models": {
        "Aegis-7B-Chat": {
          "name": "Aegis 7B Chat",
          "tool_call": true,
          "limit": {
            "context": 32768,
            "output": 4096
          }
        }
      }
    }
  }
}
```

If Aegis requires authentication, use its actual key. The Aegis API must be reachable from the machine running the MR CODE server. Android connects to MR CODE; MR CODE connects to Aegis. **The AI brain is not copied into the APK**, and the APK does not run the model by itself.

## Build

From this directory:

```sh
gradle --no-daemon assembleDebug
```

APK output: `app/build/outputs/apk/debug/app-debug.apk`.

GitHub Actions builds the Android APK and standalone Windows, Linux, and macOS CLI from the `app` branch.
