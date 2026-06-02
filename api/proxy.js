import { handleProxyRequest } from "../deploy/shared/handle-proxy.mjs";

export const config = {
  runtime: "edge"
};

export default async function handler(request) {
  const url = new URL(request.url);
  let pathname = url.pathname;
  if (pathname.startsWith("/api/proxy")) {
    const rest = pathname.slice("/api/proxy".length).replace(/^\//, "");
    pathname = rest ? `/proxy/${rest}` : "/proxy/";
  }
  return handleProxyRequest(request, pathname);
}