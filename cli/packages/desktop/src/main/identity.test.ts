import { expect, test } from "bun:test"
import { isCollidingDevShortcut, resolveIdentity } from "./identity"

test.each([
  {
    channel: "dev",
    packaged: true,
    appName: "Mr Code Dev",
    appID: "com.officialknightly.mrcode.desktop.dev",
    appUserModelID: "com.officialknightly.mrcode.desktop.dev",
  },
  {
    channel: "beta",
    packaged: true,
    appName: "Mr Code Beta",
    appID: "com.officialknightly.mrcode.desktop.beta",
    appUserModelID: "com.officialknightly.mrcode.desktop.beta",
  },
  {
    channel: "prod",
    packaged: true,
    appName: "Mr Code",
    appID: "com.officialknightly.mrcode.desktop",
    appUserModelID: "com.officialknightly.mrcode.desktop",
  },
  {
    channel: "local",
    packaged: false,
    appName: "Mr Code Dev",
    appID: "com.officialknightly.mrcode.desktop.dev",
    appUserModelID: "com.officialknightly.mrcode.desktop.local",
  },
  {
    channel: "dev",
    packaged: false,
    appName: "Mr Code Dev",
    appID: "com.officialknightly.mrcode.desktop.dev",
    appUserModelID: "com.officialknightly.mrcode.desktop.local",
  },
] as const)(
  "identity for $channel (packaged=$packaged) isolates unpackaged AUMID from installed channels",
  ({ channel, packaged, appName, appID, appUserModelID }) => {
    expect(resolveIdentity(channel, packaged)).toEqual({ appName, appID, appUserModelID })
  },
)

const installedExe = "C:\\Users\\user\\AppData\\Local\\Programs\\com.officialknightly.mrcode.desktop.dev\\Mr Code Dev.exe"

const devElectron = "D:\\repo\\node_modules\\electron\\dist\\electron.exe"

test.each([
  {
    name: "unpackaged Electron.lnk claiming the installed dev AUMID",
    shortcut: { appUserModelId: "com.officialknightly.mrcode.desktop.dev", target: devElectron },
    expected: true,
  },
  {
    name: "case-insensitive AUMID match",
    shortcut: { appUserModelId: "COM.OfficialKnightly.MrCode.Desktop.Dev", target: devElectron },
    expected: true,
  },
  {
    name: "unpackaged Electron.lnk with the isolated local AUMID",
    shortcut: { appUserModelId: "com.officialknightly.mrcode.desktop.local", target: devElectron },
    expected: false,
  },
  {
    name: "unrelated app shortcut",
    shortcut: { appUserModelId: "com.example.other", target: devElectron },
    expected: false,
  },
  {
    name: "shortcut without an AUMID",
    shortcut: { target: devElectron },
    expected: false,
  },
  {
    name: "shortcut targeting the installed executable itself",
    shortcut: { appUserModelId: "com.officialknightly.mrcode.desktop.dev", target: installedExe.toLowerCase() },
    expected: false,
  },
])("isCollidingDevShortcut returns $expected for $name", ({ shortcut, expected }) => {
  expect(isCollidingDevShortcut(shortcut, "com.officialknightly.mrcode.desktop.dev", installedExe)).toBe(expected)
})
