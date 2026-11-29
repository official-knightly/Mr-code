#!/usr/bin/env bun
import { $ } from "bun"
import { exists } from "node:fs/promises"
import path from "node:path"
import { copyBuiltCliToResources, getCurrentCli, resolveChannel } from "./utils"
import { verifyBundles } from "./verify-bundles"

const dir = path.resolve(import.meta.dir, "..")
const cli = path.resolve(dir, "../cli/dist")
const channel = resolveChannel()

process.chdir(dir)

await $`bun ./script/copy-icons.ts ${channel}`
await $`bun ./script/copy-metainfo.ts ${channel}`

let built = await exists(path.join(cli, getCurrentCli().package.replace("@opencode/", "")))

if (!built) {
  console.log("Building the MR CODE CLI locally; remote OpenCode downloads are disabled.")
  const args = ["run", "script/build.ts", "--single"]
  if (process.arch === "x64") args.push("--baseline")
  const processBuild = Bun.spawn(["bun", ...args], {
    cwd: path.resolve(dir, "../cli"),
    stdio: ["inherit", "inherit", "inherit"],
    env: process.env,
  })
  const code = await processBuild.exited
  if (code !== 0) throw new Error("Local MR CODE CLI build failed")
  built = await exists(path.join(cli, getCurrentCli().package.replace("@opencode/", "")))
}

if (!built) throw new Error(`Local MR CODE CLI build is missing from ${cli}`)

await copyBuiltCliToResources(cli)
await $`bunx electron-vite build`

await verifyBundles(path.join(dir, "out"))
