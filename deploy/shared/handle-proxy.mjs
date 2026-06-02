import {
  SERVER_CONFIG,
  corsHeaders,
  hostAllowed,
  parseProxyTarget
} from "./proxy-config.mjs";

/**
 * @param {Request} request
 * @param {string} pathname - must start with /proxy/
 */
export async function handleProxyRequest(request, pathname) {
  let parsed;
  try {
    parsed = parseProxyTarget(pathname);
  } catch (err) {
    return new Response(err.message, { status: 400 });
  }

  if (!parsed) {
    return new Response("Not found", { status: 404 });
  }

  const remote = new URL(parsed.target);
  if (!hostAllowed(remote.hostname, SERVER_CONFIG.allowProxyFor)) {
    return new Response(
      `Host is not in list of allowed hosts: ${remote.hostname}`,
      { status: 403 }
    );
  }

  const incoming = new URL(request.url);
  remote.search = incoming.search;

  if (request.method === "OPTIONS") {
    return new Response(null, {
      status: 204,
      headers: corsHeaders(parsed.maxAge)
    });
  }

  const headers = new Headers(request.headers);
  headers.delete("host");

  const init = {
    method: request.method,
    headers,
    redirect: "follow"
  };

  if (request.method !== "GET" && request.method !== "HEAD") {
    init.body = request.body;
  }

  let upstream;
  try {
    upstream = await fetch(remote.href, init);
  } catch (err) {
    return new Response(`Proxy error: ${err.message}`, { status: 502 });
  }

  const outHeaders = new Headers(upstream.headers);
  for (const [key, value] of Object.entries(corsHeaders(parsed.maxAge))) {
    outHeaders.set(key, value);
  }

  return new Response(upstream.body, {
    status: upstream.status,
    statusText: upstream.statusText,
    headers: outHeaders
  });
}

export function serverConfigJson() {
  return SERVER_CONFIG;
}