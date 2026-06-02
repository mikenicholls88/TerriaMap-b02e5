import { handleProxyRequest } from "../../deploy/shared/handle-proxy.mjs";

export const config = {
  path: ["/proxy", "/proxy/*"]
};

export default async function handler(request) {
  const url = new URL(request.url);
  return handleProxyRequest(request, url.pathname);
}