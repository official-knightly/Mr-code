const DEFAULT_BASE_URL = "http://127.0.0.1:8000";
const MODEL = process.env.AEGIS_MODEL || "gpt-3.5-turbo";

function baseUrl() {
  return (process.env.AEGIS_BASE_URL || DEFAULT_BASE_URL).replace(/\/+$/, "");
}

function completionsUrl() {
  const base = baseUrl();
  return base.endsWith("/v1") ? `${base}/chat/completions` : `${base}/v1/chat/completions`;
}

function authHeaders() {
  const headers = { "content-type": "application/json" };
  const credentials = process.env.AEGIS_API_AUTH;
  if (credentials) {
    headers.authorization = `Basic ${Buffer.from(credentials).toString("base64")}`;
  }
  return headers;
}

export async function checkBrain() {
  const base = baseUrl();
  const url = base.endsWith("/v1") ? `${base}/models` : `${base}/v1/models`;
  const response = await fetch(url, { headers: authHeaders(), signal: AbortSignal.timeout(5000) });
  if (!response.ok) {
    throw new Error(`Aegis API returned HTTP ${response.status} at ${url}`);
  }
  return response.json();
}

export async function askBrain(messages, functions = undefined) {
  const payload = {
    model: MODEL,
    messages,
    temperature: 0.2,
    stream: false
  };
  if (functions?.length) payload.functions = functions;

  const response = await fetch(completionsUrl(), {
    method: "POST",
    headers: authHeaders(),
    body: JSON.stringify(payload),
    signal: AbortSignal.timeout(180000)
  });

  const raw = await response.text();
  if (!response.ok) {
    throw new Error(`Aegis API returned HTTP ${response.status}: ${raw.slice(0, 1200)}`);
  }

  let data;
  try {
    data = JSON.parse(raw);
  } catch {
    throw new Error("Aegis returned a non-JSON completion response.");
  }

  const choice = data?.choices?.[0];
  if (!choice?.message) throw new Error("Aegis response did not contain choices[0].message.");
  return choice.message;
}

export function modelName() {
  return MODEL;
}
