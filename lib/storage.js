import { createHash } from "node:crypto";
import { chmodSync, mkdirSync } from "node:fs";
import { resolve } from "node:path";
import { DatabaseSync } from "node:sqlite";

const databases = new Map();

export function environmentDatabase(settings, directory = resolve(".data")) {
  const scope = JSON.stringify([
    settings.issuer,
    settings.clientId,
    settings.resource,
    settings.origin,
  ]);
  const name = createHash("sha256").update(scope).digest("hex");
  const path = resolve(directory, name + ".sqlite");
  if (databases.has(path)) return databases.get(path);
  mkdirSync(directory, { recursive: true, mode: 0o700 });
  const db = new DatabaseSync(path);
  chmodSync(path, 0o600);
  db.exec("PRAGMA busy_timeout=3000");
  db.exec(
    "CREATE TABLE IF NOT EXISTS session (id TEXT PRIMARY KEY, phase TEXT NOT NULL, payload TEXT NOT NULL, expires INTEGER NOT NULL)",
  );
  databases.set(path, db);
  return db;
}

// The login route may have awaited a remote check. Only the exact local session it checked can be retired.
export function storeSession(db, next, previous) {
  db.exec("BEGIN IMMEDIATE");
  try {
    if (previous) {
      const retired = db.prepare(
        "UPDATE session SET phase='revoking' WHERE id=? AND phase='active' AND payload=? AND expires>?",
      ).run(previous.id, previous.payload, next.now);
      if (retired.changes !== 1) {
        db.exec("ROLLBACK");
        return false;
      }
    }
    db.prepare("DELETE FROM session WHERE expires<=? AND phase!='revoking'").run(next.now);
    db.prepare("INSERT INTO session VALUES (?, ?, ?, ?)").run(
      next.id, next.phase, next.payload, next.expires,
    );
    db.exec("COMMIT");
    return true;
  } catch (error) {
    db.exec("ROLLBACK");
    throw error;
  }
}
