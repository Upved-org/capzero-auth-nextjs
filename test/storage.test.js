import { strict as assert } from "node:assert";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import { environmentDatabase, storeSession } from "../lib/storage.js";

test("changing an issuer, client, resource or app origin isolates stored sessions and pending revocations", () => {
  const dir = mkdtempSync(join(tmpdir(), "oidc-session-"));
  const original = {
    issuer: "https://login.example.test",
    clientId: "development",
    resource: "https://dev.example.test/api",
    origin: "https://dev.example.test",
  };
  const db = environmentDatabase(original, dir);
  db.prepare("INSERT INTO session VALUES (?, ?, ?, ?)").run(
    "old",
    "revoking",
    "synthetic",
    Date.now() + 1000,
  );
  for (const key of Object.keys(original)) {
    const other = environmentDatabase(
      { ...original, [key]: original[key] + "-changed" },
      dir,
    );
    assert.equal(other.prepare("SELECT count(*) AS n FROM session").get().n, 0);
  }
  assert.equal(
    environmentDatabase(original, dir)
      .prepare("SELECT count(*) AS n FROM session")
      .get().n,
    1,
  );
});

test("sign-in cannot retire a session refreshed in another request, and a failed insertion preserves the prior session", () => {
  const db = environmentDatabase({
    issuer: "https://issuer.example.test", clientId: "example", resource: "https://example.test/api", origin: "https://example.test",
  }, mkdtempSync(join(tmpdir(), "auth-recovery-")));
  const now = Date.now();
  const active = { id: "previous", phase: "active", payload: JSON.stringify({ revision: 1 }), now, expires: now + 60_000 };
  const start = { ...active, id: "next", phase: "starting", payload: "{}" };
  assert.equal(storeSession(db, active), true);
  const refreshed = JSON.stringify({ revision: 2 });
  db.prepare("UPDATE session SET payload=? WHERE id=?").run(refreshed, active.id);
  const read = (id) => db.prepare("SELECT phase, payload FROM session WHERE id=?").get(id);
  assert.equal(storeSession(db, start, active), false);
  assert.equal(read(active.id).phase, "active");
  assert.equal(read(active.id).payload, refreshed);
  assert.equal(read(start.id), undefined);
  const current = { ...active, payload: refreshed };
  assert.throws(() => storeSession(db, { ...start, id: active.id }, current));
  assert.equal(read(active.id).phase, "active");
  assert.equal(storeSession(db, start, current), true);
  assert.equal(read(active.id).phase, "revoking");
  assert.equal(read(start.id).phase, "starting");
  assert.equal(storeSession(db, { ...start, id: "other" }, current), false);
  assert.equal(read("other"), undefined);
});
