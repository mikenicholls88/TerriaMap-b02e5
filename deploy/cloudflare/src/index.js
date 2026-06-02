/**
 * TerriaMap on Cloudflare Workers — static wwwroot + terriajs-server-compatible routes.
 */

const DEFAULT_MAX_AGE = 3600;

const SERVER_CONFIG = {
  allowProxyFor: [
    "githubusercontent.com",
    "nicta.com.au",
    "gov.au",
    "csiro.au",
    "argo.jcommops.org",
    "www.abc.net.au",
    "geoserver.aurin.org.au",
    "mapsengine.google.com",
    "s3-ap-southeast-2.amazonaws.com",
    "adelaidecitycouncil.com",
    "www.dptiapps.com.au",
    "geoserver-123.aodn.org.au",
    "geoserver.imos.org.au",
    "nci.org.au",
    "static.nationalmap.nicta.com.au",
    "gov",
    "gov.uk",
    "gov.nz",
    "data61.io",
    "services.aremi.data61.io",
    "gis.aremi.data61.io",
    "tiles.maps.eox.at",
    "tile-test.terria.io",
    "transport.nsw.gov.au",
    "ga.gov.au",
    "storage.googleapis.com"
  ],
  proxyAllDomains: false,
  version: "5.0.0-alpha.2"
};

const DURATION_REGEX = /^_(\d+)([smhdwy])\//;

function hostAllowed(hostname, allowList) {
  const host = hostname.toLowerCase();
  return allowList.some((domain) => {
    const d = domain.toLowerCase();
    return host === d || host.endsWith("." + d);
  });
}

function parseDurationPrefix(pathAfterProxy) {
  const match = DURATION_REGEX.exec(pathAfterProxy);
  if (!match) {
    return { maxAge: DEFAULT_MAX_AGE, rest: pathAfterProxy };
  }
  const units = { s: 1, m: 60, h: 3600, d: 86400, w: 604800, y: 31536000 };
  const value = Number(match[1]);
  const unit = units[match[2]];
  if (!unit) {
    throw new Error("Invalid duration");
  }
  return {
    maxAge: value * unit,
    rest: pathAfterProxy.slice(match[0].length)
  };
}

function parseProxyTarget(pathname) {
  if (!pathname.startsWith("/proxy/")) {
    return null;
  }
  let rest = pathname.slice("/proxy/".length);
  const { maxAge, rest: targetPart } = parseDurationPrefix(rest);
  if (!targetPart) {
    throw new Error("No url specified.");
  }
  let target = targetPart;
  if (!/^https?:\/\//i.test(target)) {
    target = `http://${target}`;
  }
  const protocol = target.split(":")[0].toLowerCase();
  if (protocol !== "http" && protocol !== "https") {
    throw new Error(`Protocol not allowed: ${protocol}`);
  }
  return { target, maxAge };
}

function corsHeaders(maxAge) {
  return {
    "access-control-allow-origin": "*",
    "access-control-allow-methods": "GET, POST, HEAD, OPTIONS",
    "access-control-allow-headers": "*",
    "cache-control": `public,max-age=${maxAge}`
  };
}

async function handleProxy(request) {
  const url = new URL(request.url);
  let parsed;
  try {
    parsed = parseProxyTarget(url.pathname);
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

  remote.search = url.search;

  if (request.method === "OPTIONS") {
    return new Response(null, { status: 204, headers: corsHeaders(parsed.maxAge) });
  }

  const init = {
    method: request.method,
    headers: new Headers(request.headers),
    redirect: "follow"
  };
  init.headers.delete("host");

  if (request.method !== "GET" && request.method !== "HEAD") {
    init.body = request.body;
  }

  let upstream;
  try {
    upstream = await fetch(remote.href, init);
  } catch (err) {
    return new Response(`Proxy error: ${err.message}`, { status: 502 });
  }

  const headers = new Headers(upstream.headers);
  for (const [key, value] of Object.entries(corsHeaders(parsed.maxAge))) {
    headers.set(key, value);
  }

  return new Response(upstream.body, {
    status: upstream.status,
    statusText: upstream.statusText,
    headers
  });
}

function flattenLayers(catalog, path = []) {
  const layers = [];
  for (const item of catalog || []) {
    const p = [...path, item.name || item.id || "?"];
    if (item.url && item.type && item.type !== "group") {
      layers.push({
        id: item.id,
        name: item.name,
        type: item.type,
        url: item.url,
        path: p.join(" / ")
      });
    }
    if (item.members) {
      layers.push(...flattenLayers(item.members, p));
    }
  }
  return layers;
}

async function handleMcp(request, env, url) {
  const cors = { "access-control-allow-origin": "*" };
  if (request.method === "OPTIONS") {
    return new Response(null, { status: 204, headers: cors });
  }

  const catResp = await env.ASSETS.fetch(
    new URL("/init/platform.json", url.origin)
  );
  if (!catResp.ok) {
    return Response.json({ error: "Platform catalog not found" }, { status: 404, headers: cors });
  }
  const platformCatalog = await catResp.json();
  const root = platformCatalog.catalog?.[0];
  const layers = flattenLayers(root?.members || []);
  const sub = url.pathname.replace(/^\/api\/mcp\/?/, "") || "catalog";

  if (sub === "catalog" || sub === "") {
    return Response.json(
      {
        name: "Terria Platform Catalog",
        description: root?.description,
        layerCount: layers.length,
        initFile: "platform",
        mapUrl: "/"
      },
      { headers: cors }
    );
  }

  if (sub === "layers") {
    const q = url.searchParams.get("q")?.toLowerCase();
    const filtered = q
      ? layers.filter(
          (l) =>
            l.name?.toLowerCase().includes(q) ||
            l.path?.toLowerCase().includes(q)
        )
      : layers;
    return Response.json({ layers: filtered }, { headers: cors });
  }

  if (sub === "add-to-workbench" && request.method === "POST") {
    const body = await request.json().catch(() => ({}));
    const layer = layers.find((l) => l.id === body.layerId);
    if (!layer) {
      return Response.json({ error: "Unknown layerId" }, { status: 404, headers: cors });
    }
    return Response.json({ action: "open_map_with_layer", layer }, { headers: cors });
  }

  return Response.json({ error: "Not found" }, { status: 404, headers: cors });
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);

    if (url.pathname.startsWith("/api/mcp")) {
      return handleMcp(request, env, url);
    }

    if (url.pathname.startsWith("/serverconfig")) {
      return Response.json(SERVER_CONFIG, {
        headers: { "access-control-allow-origin": "*" }
      });
    }

    if (url.pathname.startsWith("/proxy")) {
      return handleProxy(request);
    }

    if (url.pathname.startsWith("/proj4def/")) {
      return new Response("Proj4 lookup not available on Cloudflare deployment.", {
        status: 501,
        headers: { "access-control-allow-origin": "*" }
      });
    }

    return env.ASSETS.fetch(request);
  }
};