import assert from "node:assert/strict";
import { afterEach, mock, test } from "node:test";
import { getBountyAttempts } from "../../src/lib/api/bounties";
import { ApiError } from "../../src/lib/api/client";

const result = { items: [], total: 45, page: 2, pageSize: 20 };
afterEach(() => mock.restoreAll());

test("requests an encoded attempts path with page, credentials and cancellation", async () => {
  const controller = new AbortController();
  mock.method(globalThis, "fetch", async (url: Parameters<typeof fetch>[0], init?: RequestInit) => {
    assert.ok(String(url).endsWith("/bounties/id%2Fwith%20space/attempts?page=2"));
    assert.equal(init?.method, "GET");
    assert.equal(init?.credentials, "include");
    assert.equal(init?.cache, "no-store");
    assert.equal(init?.signal, controller.signal);
    return Response.json(result);
  });
  assert.deepEqual(await getBountyAttempts("id/with space", 2, controller.signal), result);
});

test("defaults to page one", async () => {
  mock.method(globalThis, "fetch", async (url: Parameters<typeof fetch>[0]) => {
    assert.ok(String(url).endsWith("/bounties/bounty/attempts?page=1"));
    return Response.json({ ...result, page: 1 });
  });
  assert.equal((await getBountyAttempts("bounty")).page, 1);
});

test("rejects invalid pages before transport", async () => {
  const transport = mock.method(globalThis, "fetch", async () => Response.json(result));
  for (const page of [0, -1, 1.5, NaN, Infinity]) {
    await assert.rejects(getBountyAttempts("bounty", page));
  }
  assert.equal(transport.mock.callCount(), 0);
});

test("rejects malformed successful responses", async () => {
  for (const payload of [[], { ...result, total: -1 }, { ...result, page: 0 },
    { ...result, pageSize: 0 }, { ...result, items: [{}] }]) {
    const transport = mock.method(globalThis, "fetch", async () => Response.json(payload));
    await assert.rejects(getBountyAttempts("bounty"));
    transport.mock.restore();
  }
});

test("preserves API errors", async () => {
  mock.method(globalThis, "fetch", async () => Response.json(
    { code: "BOUNTY_NOT_FOUND", error: "Bounty not found" }, { status: 404 },
  ));
  await assert.rejects(getBountyAttempts("missing"), (error: unknown) => {
    assert.ok(error instanceof ApiError);
    assert.equal(error.status, 404);
    assert.equal(error.code, "BOUNTY_NOT_FOUND");
    return true;
  });
});

test("propagates request cancellation", async () => {
  mock.method(globalThis, "fetch", async () => { throw new DOMException("Aborted", "AbortError"); });
  await assert.rejects(getBountyAttempts("bounty"), { name: "AbortError" });
});
