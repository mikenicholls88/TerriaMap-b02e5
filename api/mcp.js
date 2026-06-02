export const config = {
  runtime: "edge"
};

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

export default async function handler(request) {
  const cors = { "access-control-allow-origin": "*" };
  if (request.method === "OPTIONS") {
    return new Response(null, { status: 204, headers: cors });
  }

  const url = new URL(request.url);
  let sub = url.pathname.replace(/^\/api\/mcp\/?/, "") || "catalog";
  if (sub.startsWith("/")) {
    sub = sub.slice(1);
  }

  const catResp = await fetch(new URL("/init/platform.json", url.origin));
  if (!catResp.ok) {
    return Response.json({ error: "Catalog not found" }, { status: 404, headers: cors });
  }
  const platformCatalog = await catResp.json();
  const root = platformCatalog.catalog?.[0];
  const layers = flattenLayers(root?.members || []);

  if (sub === "catalog" || sub === "") {
    return Response.json(
      {
        name: "Terria Platform Catalog",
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

  return Response.json(
    { error: "Not found", endpoints: ["/api/mcp/catalog", "/api/mcp/layers"] },
    { status: 404, headers: cors }
  );
}