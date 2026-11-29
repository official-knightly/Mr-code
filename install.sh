#!/usr/bin/env bash
set -euo pipefail
REPO="official-knightly/Mr-code"
VERSION="${MR_CODE_VERSION:-latest}"
OS="$(uname -s)"
ARCH="$(uname -m)"
case "$OS" in
  Linux) ASSET="MR-CODE-Linux-x64.tar.gz"; [ "$ARCH" = "x86_64" ] || { echo "Linux x86_64 only for now." >&2; exit 1; } ;;
  Darwin)
    [ "$ARCH" = "arm64" ] || { echo "Apple Silicon macOS only for now." >&2; exit 1; }
    ASSET="MR-CODE-macOS-arm64.tar.gz"
    ;;
  *) echo "Use install.ps1 on Windows." >&2; exit 1 ;;
esac
if [ "$VERSION" = "latest" ]; then URL="https://github.com/$REPO/releases/latest/download/$ASSET"; else URL="https://github.com/$REPO/releases/download/$VERSION/$ASSET"; fi
TMP="$(mktemp -d)"
trap 'rm -rf "$TMP"' EXIT
curl -fL --retry 3 "$URL" -o "$TMP/mr-code.tar.gz"
mkdir -p "$TMP/unpacked" "$HOME/.local/bin"
tar -xzf "$TMP/mr-code.tar.gz" -C "$TMP/unpacked"
[ -s "$TMP/unpacked/mr-code" ] || { echo "Release archive did not contain mr-code." >&2; exit 1; }
install -m 755 "$TMP/unpacked/mr-code" "$HOME/.local/bin/mr-code"
case ":$PATH:" in *":$HOME/.local/bin:"*) ;; *)
  touch "$HOME/.profile"
  grep -Fq 'export PATH="$HOME/.local/bin:$PATH"' "$HOME/.profile" || printf '\nexport PATH="$HOME/.local/bin:$PATH"\n' >> "$HOME/.profile"
  ;;
esac
echo "Mr Code installed. Open a new terminal and run: mr-code"
