import { describe, expect, it } from "vitest";
import { asSandboxId } from "@/domain/ids";
import { templateFor } from "@/domain/templates";
import { DEMO_LIBRARY } from "./demo/demoContent";
import { SeedDemoSandbox } from "./demo/seedDemoSandbox";
import { EnsureSandbox } from "./ensureSandbox";
import { inMemoryAdapters } from "./testing/inMemoryAdapters";

const sandboxId = asSandboxId("sbx");

function setup() {
  const adapters = inMemoryAdapters();
  const seeder = new SeedDemoSandbox(templateFor, adapters.dossiers, adapters.library, adapters.storage, {
    render: async () => new Uint8Array([1]),
  });
  return { ...adapters, ensureSandbox: new EnsureSandbox(adapters.sandboxes, adapters.storage, seeder) };
}

async function contents(adapters: ReturnType<typeof setup>) {
  return {
    dossiers: (await adapters.dossiers.listSummaries(sandboxId)).length,
    library: (await adapters.library.listSummaries(sandboxId)).length,
    files: adapters.storage.paths().length,
  };
}

describe("EnsureSandbox", () => {
  it("seeds a new sandbox once and leaves it alone on later visits", async () => {
    const adapters = setup();
    await adapters.ensureSandbox.execute(sandboxId);
    await adapters.ensureSandbox.execute(sandboxId);
    expect(await contents(adapters)).toEqual({ dossiers: 1, library: DEMO_LIBRARY.length, files: DEMO_LIBRARY.length });
  });

  it("retries a seed that failed part-way and ends with no duplicates", async () => {
    const adapters = setup();
    adapters.dossiers.failNextCreate = true;

    await expect(adapters.ensureSandbox.execute(sandboxId)).rejects.toThrow("simulated database failure");
    // The failed attempt left Library Documents and files behind.
    expect(await contents(adapters)).toEqual({ dossiers: 0, library: DEMO_LIBRARY.length, files: DEMO_LIBRARY.length });

    // While the lease is held, nobody else seeds.
    await adapters.ensureSandbox.execute(sandboxId);
    expect((await contents(adapters)).dossiers).toBe(0);

    adapters.sandboxes.leaseExpired = true;
    await adapters.ensureSandbox.execute(sandboxId);
    expect(await contents(adapters)).toEqual({ dossiers: 1, library: DEMO_LIBRARY.length, files: DEMO_LIBRARY.length });
  });
});
