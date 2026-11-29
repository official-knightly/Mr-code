#!/usr/bin/env node
import readline from "node:readline/promises";
import { stdin, stdout } from "node:process";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { checkBrain, modelName } from "./brain.js";
import { runAgent } from "./agent.js";
import { startAppServer } from "./app-server.js";

const here = path.dirname(fileURLToPath(import.meta.url));
const VERSION = "0.1.0";

function help() {
  console.log(`
Mr Code ${VERSION} — local CLI for Mr Aegis

Usage:
  mr-code [command] [prompt]

Commands:
  ask <prompt>       Ask a question (read-only)
  plan <prompt>      Plan a task without changing files
  build <prompt>     Coding agent (writes/commands need approval)
  debug <prompt>     Diagnose with read-only inspection tools
  app                Start the local browser app
  dev                Start the local browser app
  doctor             Check the local Mr Aegis API
  --help             Show this help
  --version          Show version

Environment:
  AEGIS_BASE_URL     API base URL (default http://127.0.0.1:8000)
  AEGIS_MODEL        API model label (default gpt-3.5-turbo)
  AEGIS_API_AUTH     Optional user:password for Basic Auth
  MR_CODE_PORT       Browser app port (default 4173)

Examples:
  mr-code ask "Explain this repository"
  mr-code plan "Add dark mode to the settings page"
  mr-code build "Find and fix the failing test"
`);
}

function makeConfirm(rl) {
  return async (action) => {
    console.log(`\nApproval required: ${action}`);
    const answer = (await rl.question("Allow? [y/N] ")).trim().toLowerCase();
    return answer === "y" || answer === "yes";
  };
}

async function oneShot(mode, prompt, rl) {
  const root = process.cwd();
  console.log(`Mr Code • ${mode.toUpperCase()} • workspace: ${root}\n`);
  await runAgent({
    mode,
    prompt,
    root,
    confirm: makeConfirm(rl),
    onText: (text) => {
      if (text.startsWith("\n[tool:")) console.log(text);
    }
  }).then(answer => {
    console.log(answer);
  });
}

async function interactive() {
  const rl = readline.createInterface({ input: stdin, output: stdout });
  let mode = "ask";
  console.log(`Mr Code ${VERSION} — connected to local Mr Aegis\nType /help for commands, /exit to quit. Current mode: ${mode}\n`);
  try {
    while (true) {
      const line = (await rl.question(`mr-code[${mode}]> `)).trim();
      if (!line) continue;
      if (line === "/exit" || line === "/quit") break;
      if (line === "/help") {
        console.log("/mode ask|plan|build|debug  Change mode\n/exit                      Quit");
        continue;
      }
      if (line.startsWith("/mode ")) {
        const next = line.slice(6).trim().toLowerCase();
        if (!["ask", "plan", "build", "debug"].includes(next)) console.log("Choose ask, plan, build or debug.");
        else {
          mode = next;
          console.log(`Mode changed to ${mode}.`);
        }
        continue;
      }
      try {
        console.log("");
        const answer = await runAgent({ mode, prompt: line, root: process.cwd(), confirm: makeConfirm(rl) });
        console.log(answer);
        console.log("");
      } catch (error) {
        console.error(`\nMr Code error: ${error.message || String(error)}\n`);
      }
    }
  } finally {
    rl.close();
  }
}

async function main() {
  const [command, ...args] = process.argv.slice(2);
  if (!command || command === "chat") return interactive();
  if (command === "--help" || command === "-h" || command === "help") return help();
  if (command === "--version" || command === "-v" || command === "version") return console.log(VERSION);

  if (command === "doctor") {
    try {
      const data = await checkBrain();
      console.log("Mr Aegis API: online");
      console.log(`Endpoint: ${process.env.AEGIS_BASE_URL || "http://127.0.0.1:8000"}`);
      console.log(`Model label: ${modelName()}`);
      console.log(`Models returned: ${(data.data || []).map(x => x.id).join(", ") || "none"}`);
    } catch (error) {
      console.error(`Mr Aegis API: offline\n${error.message || String(error)}`);
      process.exitCode = 1;
    }
    return;
  }

  if (command === "app" || command === "dev") {
    startAppServer();
    return;
  }

  if (["ask", "plan", "build", "debug"].includes(command)) {
    const prompt = args.join(" ").trim();
    if (!prompt) return interactive();
    const rl = readline.createInterface({ input: stdin, output: stdout });
    try {
      await oneShot(command, prompt, rl);
    } finally {
      rl.close();
    }
    return;
  }

  console.error(`Unknown command: ${command}\n`);
  help();
  process.exitCode = 1;
}

main().catch(error => {
  console.error(error.stack || error.message || String(error));
  process.exitCode = 1;
});
