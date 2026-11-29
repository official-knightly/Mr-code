import { exec } from "node:child_process";
import { promisify } from "node:util";
import {
  lstat,
  mkdir,
  readFile,
  readdir,
  realpath,
  stat,
  writeFile
} from "node:fs/promises";
import path from "node:path";

const execAsync = promisify(exec);
const SKIP = new Set([".git", "node_modules", ".venv", "venv", "__pycache__", ".next", "dist", "build"]);

const schemas = [
  {
    name: "list_files",
    description: "List project files under a relative directory. Hidden dependency/build folders are skipped.",
    parameters: { type: "object", properties: { path: { type: "string", description: "Relative directory, default ." } }, required: [] }
  },
  {
    name: "read_file",
    description: "Read a UTF-8 text file inside the project workspace.",
    parameters: { type: "object", properties: { path: { type: "string" } }, required: ["path"] }
  },
  {
    name: "search_files",
    description: "Search text inside project files. Returns matching file paths and line numbers.",
    parameters: { type: "object", properties: { query: { type: "string" }, path: { type: "string", description: "Optional relative directory, default ." } }, required: ["query"] }
  },
  {
    name: "write_file",
    description: "Create or replace a UTF-8 text file inside the workspace. The user must approve the write.",
    parameters: { type: "object", properties: { path: { type: "string" }, content: { type: "string" } }, required: ["path", "content"] }
  },
  {
    name: "replace_in_file",
    description: "Replace an exact text string in a workspace file. The user must approve the change.",
    parameters: { type: "object", properties: { path: { type: "string" }, find: { type: "string" }, replace: { type: "string" } }, required: ["path", "find", "replace"] }
  },
  {
    name: "run_command",
    description: "Run a shell command in the workspace. The user must approve the exact command first.",
    parameters: { type: "object", properties: { command: { type: "string" } }, required: ["command"] }
  }
];

export function toolSchemas(mode) {
  if (mode === "debug") return schemas.filter(x => ["list_files", "read_file", "search_files", "run_command"].includes(x.name));
  return schemas;
}

function inside(root, target) {
  const rel = path.relative(root, target);
  return rel === "" || (!rel.startsWith(`..${path.sep}`) && rel !== ".." && !path.isAbsolute(rel));
}

async function safePath(rootInput, relativePath) {
  const root = await realpath(rootInput);
  const target = path.resolve(root, relativePath || ".");
  if (!inside(root, target)) throw new Error("That path is outside the current workspace.");

  let ancestor = target;
  while (true) {
    try {
      const resolved = await realpath(ancestor);
      if (!inside(root, resolved)) throw new Error("That path resolves outside the current workspace.");
      break;
    } catch (error) {
      if (error.code !== "ENOENT") throw error;
      const parent = path.dirname(ancestor);
      if (parent === ancestor) throw error;
      ancestor = parent;
    }
  }
  return target;
}

async function collectFiles(root, dir, output, limit = 500) {
  if (output.length >= limit) return;
  let entries;
  try {
    entries = await readdir(dir, { withFileTypes: true });
  } catch {
    return;
  }
  for (const entry of entries) {
    if (output.length >= limit) break;
    if (SKIP.has(entry.name) || entry.name.startsWith(".git")) continue;
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      await collectFiles(root, full, output, limit);
    } else if (entry.isFile()) {
      output.push(path.relative(root, full).replaceAll(path.sep, "/"));
    }
  }
}

async function confirm(action, prompt) {
  return prompt ? Boolean(await prompt(action)) : false;
}

export async function executeTool(name, args, options) {
  const root = path.resolve(options.root || process.cwd());
  const approve = options.confirm;
  try {
    if (name === "list_files") {
      const dir = await safePath(root, args.path || ".");
      const items = [];
      await collectFiles(root, dir, items);
      return items.length ? items.join("\n") : "(No project files found.)";
    }

    if (name === "read_file") {
      const file = await safePath(root, args.path);
      const info = await stat(file);
      if (!info.isFile()) throw new Error("Path is not a file.");
      if (info.size > 150000) throw new Error("File is larger than the 150 KB read limit.");
      return await readFile(file, "utf8");
    }

    if (name === "search_files") {
      const dir = await safePath(root, args.path || ".");
      const files = [];
      await collectFiles(root, dir, files);
      const needle = String(args.query || "").toLowerCase();
      if (!needle) throw new Error("Search query cannot be empty.");
      const matches = [];
      for (const rel of files) {
        if (matches.length >= 100) break;
        const file = await safePath(root, rel);
        try {
          const info = await stat(file);
          if (info.size > 150000) continue;
          const lines = (await readFile(file, "utf8")).split(/\r?\n/);
          lines.forEach((line, i) => {
            if (line.toLowerCase().includes(needle) && matches.length < 100) {
              matches.push(`${rel}:${i + 1}: ${line.slice(0, 400)}`);
            }
          });
        } catch {
          // Skip binary or unreadable files.
        }
      }
      return matches.length ? matches.join("\n") : "No matches found.";
    }

    if (name === "write_file") {
      const file = await safePath(root, args.path);
      const action = `Write ${path.relative(root, file)} (${String(args.content).length} characters)`;
      if (!(await confirm(action, approve))) return "User declined the file write.";
      await mkdir(path.dirname(file), { recursive: true });
      await writeFile(file, String(args.content), "utf8");
      return `Wrote ${path.relative(root, file)}.`;
    }

    if (name === "replace_in_file") {
      const file = await safePath(root, args.path);
      const before = await readFile(file, "utf8");
      const find = String(args.find);
      if (!find) throw new Error("The find value cannot be empty.");
      if (!before.includes(find)) return "No change made: the exact text was not found.";
      const after = before.replaceAll(find, String(args.replace));
      if (!(await confirm(`Replace text in ${path.relative(root, file)}`, approve))) return "User declined the file edit.";
      await writeFile(file, after, "utf8");
      return `Updated ${path.relative(root, file)}.`;
    }

    if (name === "run_command") {
      const command = String(args.command || "").trim();
      if (!command) throw new Error("Command cannot be empty.");
      if (!(await confirm(`Run command: ${command}`, approve))) return "User declined the command.";
      const windows = process.platform === "win32";
      const result = await execAsync(command, {
        cwd: root,
        shell: windows ? "cmd.exe" : "/bin/sh",
        timeout: 120000,
        maxBuffer: 1024 * 1024,
        windowsHide: true
      });
      return [result.stdout, result.stderr].filter(Boolean).join("\n").slice(0, 12000) || "(Command completed with no output.)";
    }

    throw new Error(`Unknown tool: ${name}`);
  } catch (error) {
    return `Tool error: ${error.message || String(error)}`;
  }
}
