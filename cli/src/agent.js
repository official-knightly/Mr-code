import { askBrain } from "./brain.js";
import { executeTool, toolSchemas } from "./tools.js";

const BASE_SYSTEM = `You are Mr Code, the local coding agent connected to the Mr Aegis model running on this computer.
Be accurate and practical. Inspect project files before making assumptions. Do not claim that an action succeeded unless the tool result confirms it. The workspace root is the only permitted project area. Ask for clarification when the task cannot be safely inferred.`;

const MODE_PROMPTS = {
  ask: "Answer questions and explain code. Do not modify the workspace. You have no project tools.",
  plan: "Create a clear implementation plan. Do not modify files or execute commands. Prefer small, ordered steps and mention risks.",
  build: "Work as a coding agent. Inspect first, make only task-relevant changes, and verify them with suitable commands. Every write and command requires user approval.",
  debug: "Diagnose the issue from evidence. Prefer read-only inspection. A command may be run only after the user approves it. Do not edit files in debug mode."
};

function parseArguments(raw) {
  try {
    return JSON.parse(raw);
  } catch {
    throw new Error(`Mr Aegis returned invalid tool arguments: ${String(raw).slice(0, 400)}`);
  }
}

export async function runAgent({ prompt, mode = "ask", root = process.cwd(), confirm, onText = () => {} }) {
  if (!prompt?.trim()) throw new Error("Prompt cannot be empty.");
  const canUseTools = mode === "build" || mode === "debug";
  const functions = canUseTools ? toolSchemas(mode) : undefined;
  const messages = [
    { role: "system", content: `${BASE_SYSTEM}\n\nMODE: ${mode.toUpperCase()}\n${MODE_PROMPTS[mode] || MODE_PROMPTS.ask}\nWorkspace: ${root}` },
    { role: "user", content: prompt }
  ];

  for (let step = 0; step < 12; step += 1) {
    const message = await askBrain(messages, functions);
    if (!message.function_call) {
      const answer = message.content || "(The model returned an empty response.)";
      onText(answer);
      return answer;
    }

    const call = message.function_call;
    const args = parseArguments(call.arguments || "{}");
    messages.push({
      role: "assistant",
      content: message.content || "",
      function_call: call
    });

    const result = await executeTool(call.name, args, { root, confirm });
    messages.push({ role: "function", name: call.name, content: result });
    onText(`\n[tool: ${call.name}] ${result.slice(0, 1200)}\n`);
  }

  throw new Error("Stopped after 12 tool steps to prevent an unbounded agent loop.");
}
