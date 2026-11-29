const form = document.querySelector("#composer-form");
const promptInput = document.querySelector("#prompt");
const conversation = document.querySelector("#conversation");
const welcome = document.querySelector("#welcome");
const sendButton = document.querySelector("#send");
const modeSelect = document.querySelector("#mode");
const modeName = document.querySelector("#mode-name");
const connectionDot = document.querySelector("#connection-dot");
const connectionLabel = document.querySelector("#connection-label");
const history = [];

function addMessage(role, content, extraClass = "") {
  if (welcome?.isConnected) welcome.remove();
  const item = document.createElement("div");
  item.className = `message ${role} ${extraClass}`;
  if (role === "assistant") {
    const label = document.createElement("div");
    label.className = "assistant-label";
    label.textContent = "MR CODE";
    item.append(label);
  }
  const bubble = document.createElement("div");
  bubble.className = "bubble";
  bubble.textContent = content;
  item.append(bubble);
  conversation.append(item);
  conversation.scrollTop = conversation.scrollHeight;
  return bubble;
}

async function checkConnection() {
  try {
    const response = await fetch("/api/health");
    if (!response.ok) throw new Error("API unavailable");
    connectionDot.classList.remove("offline");
    connectionLabel.textContent = "Mr Aegis connected";
  } catch {
    connectionDot.classList.add("offline");
    connectionLabel.textContent = "Mr Aegis offline";
  }
}

async function sendMessage(value) {
  const content = value.trim();
  if (!content || sendButton.disabled) return;
  addMessage("user", content);
  history.push({ role: "user", content });
  promptInput.value = "";
  promptInput.style.height = "auto";
  sendButton.disabled = true;
  const pending = addMessage("assistant", "Thinking…", "typing");

  try {
    const response = await fetch("/api/chat", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ mode: modeSelect.value, messages: history })
    });
    const data = await response.json();
    if (!response.ok) throw new Error(data.error || `Request failed: ${response.status}`);
    pending.textContent = data.content || "(Empty response)";
    pending.parentElement.classList.remove("typing");
    history.push({ role: "assistant", content: data.content || "" });
  } catch (error) {
    pending.textContent = error.message || String(error);
    pending.classList.add("error");
  } finally {
    sendButton.disabled = false;
    promptInput.focus();
  }
}

form.addEventListener("submit", event => {
  event.preventDefault();
  sendMessage(promptInput.value);
});

promptInput.addEventListener("keydown", event => {
  if (event.key === "Enter" && !event.shiftKey) {
    event.preventDefault();
    form.requestSubmit();
  }
});
promptInput.addEventListener("input", () => {
  promptInput.style.height = "auto";
  promptInput.style.height = `${Math.min(promptInput.scrollHeight, 180)}px`;
});

modeSelect.addEventListener("change", () => {
  modeName.textContent = modeSelect.value === "plan" ? "Plan" : "Ask";
});

document.querySelectorAll("[data-prompt]").forEach(button => {
  button.addEventListener("click", () => sendMessage(button.dataset.prompt || ""));
});

document.querySelector("#new-chat").addEventListener("click", () => {
  history.length = 0;
  conversation.innerHTML = "";
  const template = document.querySelector("#welcome");
  if (template) conversation.append(template);
  else location.reload();
  promptInput.focus();
});

checkConnection();
setInterval(checkConnection, 15000);
