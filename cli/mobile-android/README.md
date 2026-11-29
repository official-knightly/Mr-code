# MR CODE for Android

This is a lightweight Android WebView client for the responsive MR CODE app. It connects only to an MR CODE server on the same device or private LAN; it rejects public hosts and does not contain any cloud AI provider.

## Run

1. Start the model and local server on your desktop from the repository's `cli` directory:
   `bun run mr-code:pull`
   `bun run mr-code:mobile-server`
2. Find the desktop's private LAN IPv4 address (for example, `192.168.1.20`).
3. Connect the phone and desktop to the same Wi-Fi.
4. Install the APK and enter `http://DESKTOP-LAN-IP:4096`.

The model continues to run on the desktop. This APK is a mobile client, not an on-device 7B inference runtime. Do not expose the server port to the public internet.

## Build

From this directory, run `gradle assembleDebug`. The debug APK is written to `app/build/outputs/apk/debug/app-debug.apk`.
