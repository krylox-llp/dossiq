import { createServer } from "node:http";
import { describe, expect, it } from "vitest";
import { isBlockedAddress, SafePdfFetcher } from "./safePdfFetcher";

describe("isBlockedAddress", () => {
  it.each(["127.0.0.1", "10.1.2.3", "172.20.0.1", "192.168.1.10", "169.254.169.254", "100.64.0.1", "0.0.0.0", "::1", "fd00::1", "fe80::1", "::ffff:127.0.0.1", "not-an-ip"])(
    "blocks %s",
    (address) => expect(isBlockedAddress(address)).toBe(true),
  );
  it.each(["8.8.8.8", "1.1.1.1", "2606:4700:4700::1111"])("allows %s", (address) => expect(isBlockedAddress(address)).toBe(false));
});

describe("SafePdfFetcher", () => {
  it("refuses links to local servers, by IP and by hostname", async () => {
    const server = createServer((_req, res) => res.end("%PDF-1.7 secret"));
    await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));
    const port = (server.address() as { port: number }).port;
    const fetcher = new SafePdfFetcher();
    try {
      await expect(fetcher.fetch(new URL(`http://127.0.0.1:${port}/a.pdf`))).rejects.toThrow(/private address/);
      await expect(fetcher.fetch(new URL(`http://localhost:${port}/a.pdf`))).rejects.toThrow(/private address/);
    } finally {
      server.close();
    }
  });
});
