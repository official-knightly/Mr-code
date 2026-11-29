import { resolveChannel } from "./utils"

const arg = process.argv[2]

const channel = arg === "dev" || arg === "beta" || arg === "prod" ? arg : resolveChannel()

const appId = channel === "prod" ? "com.officialknightly.mrcode.desktop" : `com.officialknightly.mrcode.desktop.${channel}`

const productName = channel === "prod" ? "Mr Code" : `Mr Code ${channel.charAt(0).toUpperCase() + channel.slice(1)}`

const summary = `Local-first coding assistant powered by Mr Aegis${channel !== "prod" ? ` (${channel})` : ""}`

const xml = `<?xml version="1.0" encoding="UTF-8"?>
<component type="desktop-application">
  <id>${appId}</id>

  <metadata_license>CC0-1.0</metadata_license>
  <project_license>MIT</project_license>

  <name>${productName}</name>
  <summary>${summary}</summary>

  <developer id="official-knightly">
    <name>Mr Code Contributors</name>
  </developer>

  <description>
    <p>
      Mr Code is a local-first coding assistant that connects to a model running on this computer.
    </p>
  </description>

  <launchable type="desktop-id">${appId}.desktop</launchable>

  <content_rating type="oars-1.1" />

  <url type="bugtracker">https://github.com/official-knightly/Mr-code/issues</url>
  <url type="homepage">https://github.com/official-knightly/Mr-code</url>
  <url type="vcs-browser">https://github.com/official-knightly/Mr-code</url>

</component>
`

await Bun.write(`resources/${appId}.metainfo.xml`, xml)

console.log(`Generated metainfo for ${channel} at resources/${appId}.metainfo.xml`)
