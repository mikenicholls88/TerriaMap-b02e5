import { serverConfigJson } from "../../deploy/shared/handle-proxy.mjs";

export const config = {
  path: ["/serverconfig", "/serverconfig/"]
};

export default async function handler() {
  return Response.json(serverConfigJson(), {
    headers: { "access-control-allow-origin": "*" }
  });
}