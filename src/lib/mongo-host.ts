const blockedHosts = new Set(["localhost", "localhost.localdomain", "127.0.0.1", "0.0.0.0", "::", "::1"]);

export function isLoopbackHost(hostname: string): boolean {
  const host = hostname.toLowerCase().replace(/^\[|\]$/g, "").replace(/\.$/, "");
  if (blockedHosts.has(host) || host.endsWith(".localhost")) return true;

  const ipv4 = host.split(".");
  if (ipv4.length === 4 && ipv4.every((part) => /^\d{1,3}$/.test(part) && Number(part) <= 255)) {
    const first = Number(ipv4[0]);
    if (first === 127 || first === 0) return true;
  }

  if (host.includes(":")) {
    if (host === "0:0:0:0:0:0:0:1") return true;
    const mappedV4 = host.match(/^(?:::ffff:|0:0:0:0:0:ffff:)(\d+\.\d+\.\d+\.\d+)$/);
    if (mappedV4 && isLoopbackHost(mappedV4[1])) return true;
    const mappedHex = host.match(/^(?:::ffff:|0:0:0:0:0:ffff:)([0-9a-f]{1,4}):[0-9a-f]{1,4}$/);
    if (mappedHex) {
      const firstOctet = Number.parseInt(mappedHex[1], 16) >> 8;
      if (firstOctet === 127 || firstOctet === 0) return true;
    }
  }
  return false;
}

export function validateMongoDestination(uri: string, production: boolean): void {
  let parsed: URL;
  try { parsed = new URL(uri); }
  catch { throw new Error("Invalid MONGODB_URI configuration"); }
  if (parsed.protocol !== "mongodb:" && parsed.protocol !== "mongodb+srv:") throw new Error("Invalid MONGODB_URI configuration");
  if (production && isLoopbackHost(parsed.hostname)) throw new Error("Production MongoDB URI must not use a loopback host.");
}
