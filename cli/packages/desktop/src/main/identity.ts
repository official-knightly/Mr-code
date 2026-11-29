import path from "node:path"

export type Channel = "local" | "dev" | "beta" | "prod"

const appNames: Record<Channel, string> = {
  local: "Mr Code Dev",
  dev: "Mr Code Dev",
  beta: "Mr Code Beta",
  prod: "Mr Code",
}

const appIDs: Record<Channel, string> = {
  local: "com.officialknightly.mrcode.desktop.dev",
  dev: "com.officialknightly.mrcode.desktop.dev",
  beta: "com.officialknightly.mrcode.desktop.beta",
  prod: "com.officialknightly.mrcode.desktop",
}

// Unpackaged dev runs keep the dev profile directory (`appID`), but use a separate Windows
// AppUserModelID: Electron writes a Start Menu `Electron.lnk` with the active AUMID on the first
// toast, which would otherwise shadow the installed Mr Code Dev shortcut and route its toast
// clicks to bare `electron.exe`.
const LOCAL_APP_USER_MODEL_ID = "com.officialknightly.mrcode.desktop.local"

export function resolveIdentity(channel: Channel, packaged: boolean) {
  return {
    appName: packaged ? appNames[channel] : "Mr Code Dev",
    appID: packaged ? appIDs[channel] : "com.officialknightly.mrcode.desktop.dev",
    appUserModelID: packaged ? appIDs[channel] : LOCAL_APP_USER_MODEL_ID,
  }
}

export function isCollidingDevShortcut(
  shortcut: { readonly appUserModelId?: string; readonly target: string },
  appUserModelID: string,
  execPath: string,
) {
  if (!shortcut.appUserModelId) return false

  if (shortcut.appUserModelId.toLowerCase() !== appUserModelID.toLowerCase()) return false

  return path.win32.normalize(shortcut.target).toLowerCase() !== path.win32.normalize(execPath).toLowerCase()
}
