import { lookup as dnsLookup, type LookupAddress } from "node:dns";
import { request as httpRequest, type IncomingMessage } from "node:http";
import { request as httpsRequest } from "node:https";
import { BlockList, isIP } from "node:net";
import type { PdfFetcher } from "@/application/ports";
import { InvalidPdfError, MAX_PDF_BYTES } from "@/domain/documents/pdf";

/**
 * Downloads a PDF from a public link without letting the link reach internal
 * services (SSRF): every address is checked when the connection is made (so a
 * DNS answer can't change between check and use), redirects are followed
 * manually and re-checked, and size and time are capped.
 */

const MAX_REDIRECTS = 3;
const TIMEOUT_MS = 20_000;

const BLOCKED = new BlockList();
for (const [net, prefix] of [
  ["0.0.0.0", 8], ["10.0.0.0", 8], ["100.64.0.0", 10], ["127.0.0.0", 8], ["169.254.0.0", 16], ["172.16.0.0", 12],
  ["192.0.0.0", 24], ["192.0.2.0", 24], ["192.168.0.0", 16], ["198.18.0.0", 15], ["198.51.100.0", 24], ["203.0.113.0", 24],
  ["224.0.0.0", 4], ["240.0.0.0", 4],
] as const) BLOCKED.addSubnet(net, prefix, "ipv4");
for (const [net, prefix] of [["::", 128], ["::1", 128], ["fc00::", 7], ["fe80::", 10], ["ff00::", 8], ["64:ff9b::", 96], ["2001:db8::", 32]] as const) {
  BLOCKED.addSubnet(net, prefix, "ipv6");
}

export function isBlockedAddress(address: string): boolean {
  const family = isIP(address);
  if (family === 0) return true;
  const mapped = /^::ffff:(\d+\.\d+\.\d+\.\d+)$/i.exec(address);
  if (mapped) return BLOCKED.check(mapped[1], "ipv4");
  return BLOCKED.check(address, family === 6 ? "ipv6" : "ipv4");
}

/** dns.lookup that refuses internal addresses; used by the HTTP agent at connect time. */
function safeLookup(
  hostname: string,
  options: { all?: boolean; family?: number },
  callback: (error: NodeJS.ErrnoException | null, address: string | LookupAddress[], family?: number) => void,
): void {
  dnsLookup(hostname, { ...options, all: true }, (error, addresses) => {
    if (error) return callback(error, "");
    const list = addresses as LookupAddress[];
    if (list.length === 0 || list.some((entry) => isBlockedAddress(entry.address))) {
      return callback(Object.assign(new Error("Blocked address"), { code: "EBLOCKED" }), "");
    }
    if (options.all) return callback(null, list);
    callback(null, list[0].address, list[0].family);
  });
}

function get(url: URL): Promise<IncomingMessage> {
  if (isIP(url.hostname.replace(/^\[|\]$/g, "")) && isBlockedAddress(url.hostname.replace(/^\[|\]$/g, ""))) {
    return Promise.reject(new InvalidPdfError("That link points to a private address."));
  }
  const send = url.protocol === "https:" ? httpsRequest : httpRequest;
  return new Promise((resolve, reject) => {
    const request = send(url, { method: "GET", lookup: safeLookup as never, headers: { Accept: "application/pdf,*/*;q=0.5", "User-Agent": "Dossiq/1.0" } }, resolve);
    request.setTimeout(TIMEOUT_MS, () => request.destroy(new InvalidPdfError("The link took too long to respond.")));
    request.on("error", (error: NodeJS.ErrnoException) =>
      reject(error.code === "EBLOCKED" ? new InvalidPdfError("That link points to a private address.") : error instanceof InvalidPdfError ? error : new InvalidPdfError("The PDF couldn’t be downloaded from that link.")),
    );
    request.end();
  });
}

async function readCapped(response: IncomingMessage): Promise<Uint8Array> {
  const declared = Number(response.headers["content-length"] ?? 0);
  if (declared > MAX_PDF_BYTES) {
    response.destroy();
    throw new InvalidPdfError("PDFs can be at most 25 MB.");
  }
  const chunks: Buffer[] = [];
  let total = 0;
  for await (const chunk of response) {
    total += (chunk as Buffer).length;
    if (total > MAX_PDF_BYTES) {
      response.destroy();
      throw new InvalidPdfError("PDFs can be at most 25 MB.");
    }
    chunks.push(chunk as Buffer);
  }
  return new Uint8Array(Buffer.concat(chunks));
}

export class SafePdfFetcher implements PdfFetcher {
  async fetch(url: URL): Promise<Uint8Array> {
    let current = url;
    for (let hop = 0; hop <= MAX_REDIRECTS; hop++) {
      const response = await get(current);
      const status = response.statusCode ?? 0;
      if (status >= 300 && status < 400 && response.headers.location) {
        response.resume();
        const next = new URL(response.headers.location, current);
        if (next.protocol !== "https:" && next.protocol !== "http:") throw new InvalidPdfError("The link redirected somewhere unsupported.");
        current = next;
        continue;
      }
      if (status < 200 || status >= 300) {
        response.resume();
        throw new InvalidPdfError(`The link returned an error (HTTP ${status}).`);
      }
      return readCapped(response);
    }
    throw new InvalidPdfError("The link redirected too many times.");
  }
}
