import assert from "node:assert/strict";
import test from "node:test";
import { assertLocalImportRequest } from "../src/features/printer-dashboard/infrastructure/local-request";
test("local upload checks browser Host even when Next normalizes internal URL", () => {
  assert.doesNotThrow(() =>
    assertLocalImportRequest(
      new Request("http://localhost:3001/api/printer/import", {
        headers: { host: "127.0.0.1:3001", origin: "http://127.0.0.1:3001" },
      }),
    ),
  );
  assert.doesNotThrow(() =>
    assertLocalImportRequest(
      new Request("http://localhost:3001/api/printer/import", {
        headers: { host: "localhost:3001", origin: "http://localhost:3001" },
      }),
    ),
  );
  for (const headers of [
    { host: "127.0.0.1:3001", origin: "https://example.com" },
    { host: "example.com", origin: "http://example.com" },
    { host: "127.0.0.1:3001", origin: "http://127.0.0.1:3002" },
  ])
    assert.throws(() =>
      assertLocalImportRequest(
        new Request("http://localhost:3001/api/printer/import", { headers }),
      ),
    );
});
