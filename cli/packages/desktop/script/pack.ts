#!/usr/bin/env bun
import { $ } from "bun"
import { cp, mkdir, readdir, rm } from "node:fs/promises"
import path from "node:path"
import { getCurrentCli, resolveChannel } from "./utils"

const dir = path.resolve(import.meta.dir, "..")
const out = path.resolve(dir, "../../dist/desktop")
const cli = getCurrentCli()
const os = new Map([["darwin", "mac"], ["win32", "win"]]).get(cli.os) ?? "linux"
const prepackaged = process.env.OPENCODE_DESKTOP_APP
const flags = [`--${os}`, `--${cli.cpu}`, "--publish", "never", "--config", "electron-builder.config.ts"]

process.chdir(dir)
await rm("dist", { recursive: true, force: true })
await rm(out, { recursive: true, force: true })
await mkdir(out, { recursive: true })

if (prepackaged) {
  await $`bun ./script/copy-icons.ts ${resolveChannel()}`
  await $`bunx electron-builder ${flags} --prepackaged ${prepackaged}`
  const installer = (await readdir("dist")).find((file) => file.startsWith("mr-code-desktop-win-") && file.endsWith(".exe"))
  if (!installer) throw new Error("Windows installer was not produced")
  await cp(path.join("dist", installer), path.join(out, installer))
}

if (!prepackaged && os === "linux") {
  await $`bunx electron-builder ${flags}`
  const files = (await readdir("dist")).filter((file) => /\.(AppImage|deb|rpm)$/.test(file))
  if (!files.length) throw new Error("No Linux installer artifacts were produced")
  await Promise.all(files.map((file) => cp(path.join("dist", file), path.join(out, file))))
}

if (!prepackaged && os === "mac") {
  await $`bunx electron-builder ${flags} -c.mac.identity=null`
  const files = (await readdir("dist")).filter((file) => /\.(dmg|zip)$/.test(file))
  if (!files.length) throw new Error("No macOS installer artifacts were produced")
  await Promise.all(files.map((file) => cp(path.join("dist", file), path.join(out, file))))
}

if (!prepackaged && os === "win") {
  await $`bunx electron-builder ${flags}`
  const files = (await readdir("dist")).filter((file) => file.startsWith("mr-code-desktop-win-") && /\.(exe|zip)$/.test(file))
  if (!files.some((file) => file.endsWith(".exe"))) throw new Error("No Windows NSIS installer was produced")
  if (!files.some((file) => file.endsWith(".zip"))) throw new Error("No Windows portable ZIP was produced")
  await Promise.all(files.map((file) => cp(path.join("dist", file), path.join(out, file))))
}

console.log(`MR CODE desktop artifacts are in ${out}`)
