const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
  "Access-Control-Allow-Headers": "Authorization, Content-Type",
  "Access-Control-Max-Age": "86400",
};

function json(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { "Content-Type": "application/json; charset=utf-8", ...corsHeaders },
  });
}

function unauthorized() {
  return json({ error: { message: "Invalid or missing API key", type: "authentication_error" } }, 401);
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);

    if (request.method === "OPTIONS") {
      return new Response(null, { status: 204, headers: corsHeaders });
    }

    if (url.pathname === "/healthz" && request.method === "GET") {
      return json({
        ok: true,
        service: "mr-code-api",
        backendConfigured: Boolean(env.MR_CODE_BACKEND_URL),
      });
    }

    if (!["GET", "POST"].includes(request.method) ||
        !["/v1/models", "/v1/chat/completions"].includes(url.pathname)) {
      return json({ error: { message: "Not found", type: "not_found" } }, 404);
    }

    if (!env.MR_CODE_API_KEY || !env.MR_CODE_BACKEND_URL) {
      return json({
        error: {
          message: "Mr Code API is not configured. Set MR_CODE_API_KEY and MR_CODE_BACKEND_URL.",
          type: "configuration_error",
        },
      }, 503);
    }

    const suppliedKey = request.headers.get("Authorization") || "";
    const xApiKey = request.headers.get("X-API-Key") || "";
    const bearer = suppliedKey.startsWith("Bearer ") ? suppliedKey.slice(7) : "";
    if (bearer !== env.MR_CODE_API_KEY && xApiKey !== env.MR_CODE_API_KEY) {
      return unauthorized();
    }

    let backend;
    try {
      backend = new URL(env.MR_CODE_BACKEND_URL);
    } catch {
      return json({ error: { message: "MR_CODE_BACKEND_URL must be a valid absolute URL", type: "configuration_error" } }, 503);
    }

    if (backend.protocol !== "https:" && backend.hostname !== "localhost" && backend.hostname !== "127.0.0.1") {
      return json({ error: { message: "The inference backend must use HTTPS", type: "configuration_error" } }, 503);
    }

    const target = new URL(backend.toString());
    const prefix = target.pathname.replace(/\/$/, "");
    target.pathname = prefix + url.pathname;
    target.search = url.search;

    const headers = new Headers(request.headers);
    headers.delete("Authorization");
    headers.delete("X-API-Key");
    headers.delete("Host");
    headers.delete("CF-Connecting-IP");
    if (env.MR_CODE_BACKEND_AUTH) {
      headers.set("Authorization", env.MR_CODE_BACKEND_AUTH);
    }

    try {
      const upstream = await fetch(target.toString(), {
        method: request.method,
        headers,
        body: request.method === "GET" ? undefined : request.body,
        redirect: "manual",
      });

      const responseHeaders = new Headers(upstream.headers);
      for (const [key, value] of Object.entries(corsHeaders)) {
        responseHeaders.set(key, value);
      }
      responseHeaders.set("Cache-Control", "no-store");

      return new Response(upstream.body, {
        status: upstream.status,
        statusText: upstream.statusText,
        headers: responseHeaders,
      });
    } catch {
      return json({
        error: {
          message: "Could not reach the Mr Code inference backend. Check that your own model server is online and reachable over HTTPS.",
          type: "backend_unavailable",
        },
      }, 502);
    }
  },
};
