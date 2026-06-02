export const SERVER_CONFIG = {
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

export const DEFAULT_MAX_AGE = 3600;
export const DURATION_REGEX = /^_(\d+)([smhdwy])\//;

export function hostAllowed(hostname, allowList) {
  const host = hostname.toLowerCase();
  return allowList.some((domain) => {
    const d = domain.toLowerCase();
    return host === d || host.endsWith("." + d);
  });
}

export function parseDurationPrefix(pathAfterProxy) {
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

export function parseProxyTarget(pathname) {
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

export function corsHeaders(maxAge) {
  return {
    "access-control-allow-origin": "*",
    "access-control-allow-methods": "GET, POST, HEAD, OPTIONS",
    "access-control-allow-headers": "*",
    "cache-control": `public,max-age=${maxAge}`
  };
}