# MR CODE for Android

The Android app is a native Android WebView client for the **same responsive MR CODE interface** used by the CLI server. The responsive frontend lives in `packages/app`; the standalone CLI embeds its production build so the Android app receives the complete mobile interface from the MR CODE server.

## Connect

1. On the desktop, start your existing Aegis brain/API, then start MR CODE's server from the repository's `cli` directory:

   ```sh
   bun run mr-code:mobile-server
   ```

2. Find the desktop's private LAN IPv4 address (for example, `192.168.1.20`).
3. Connect the phone and desktop to the same Wi-Fi.
4. Install MR CODE Android and enter `http://DESKTOP-LAN-IP:4096`.

The Android app keeps the server address, restores WebView navigation state, supports file uploads, downloads, audio/video capture permissions when requested by the interface, and blocks navigation away from the configured server origin.

## Aegis provider

The MR CODE server must have the Aegis OpenAI-compatible provider configured. Add the following provider entry to your existing MR CODE user config (merge it; do not replace your other settings), then select `aegis/Aegis-7B-Chat` in the model picker:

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

If your Aegis API uses authentication, replace the example `apiKey` with its actual key. The Aegis process must be reachable from the machine running the MR CODE server. The Android app talks to the MR CODE server; the server talks to the Aegis API. The model brain is not copied into the APK.

## Build

From this directory:

```sh
gradle --no-daemon assembleDebug
```

The APK is written to `app/build/outputs/apk/debug/app-debug.apk`. GitHub Actions builds and publishes the Android APK and standalone terminal CLI from the `app` branch.
