import "server-only";
import { randomBytes } from "node:crypto";
import { environmentDatabase, storeSession } from "./storage.js";
import { publicSettings } from "./settings.js";
import { cookies } from "next/headers";

const originalPayload = Symbol("original session payload");
const cookieName = "__Host-capzero-session";
const options = { secure: true, httpOnly: true, sameSite: "lax", path: "/" };

function store() {
  return environmentDatabase(publicSettings());
}

export async function save(phase, payload, seconds, previous) {
  const id = randomBytes(32).toString("base64url");
  const now = Date.now();
  const stored = storeSession(
    store(),
    { id, phase, payload: JSON.stringify(payload), now, expires: now + seconds * 1000 },
    previous && { id: previous.id, payload: previous[originalPayload] },
  );
  if (!stored) return null;
  (await cookies()).set(cookieName, id, { ...options, maxAge: seconds });
  return id;
}

export async function read(phase) {
  const id = (await cookies()).get(cookieName)?.value;
  if (!id) return null;
  const row = store()
    .prepare("SELECT payload FROM session WHERE id=? AND phase=? AND expires>?")
    .get(id, phase, Date.now());
  return row ? { ...JSON.parse(row.payload), id, [originalPayload]: row.payload } : null;
}

export async function consumeStart() {
  const id = (await cookies()).get(cookieName)?.value;
  if (!id) return null;
  const row = store()
    .prepare(
      "DELETE FROM session WHERE id=? AND phase='starting' AND expires>? RETURNING payload",
    )
    .get(id, Date.now());
  return row ? JSON.parse(row.payload) : null;
}

export function transition(id, from, to) {
  return (
    store()
      .prepare("UPDATE session SET phase=? WHERE id=? AND phase=?")
      .run(to, id, from).changes === 1
  );
}

export function finishRefresh(id, payload) {
  return (
    store()
      .prepare(
        "UPDATE session SET phase='active', payload=? WHERE id=? AND phase='refreshing'",
      )
      .run(JSON.stringify(payload), id).changes === 1
  );
}

export async function forget(id) {
  store().prepare("DELETE FROM session WHERE id=?").run(id);
  (await cookies()).delete(cookieName);
}

export function pendingRevocations() {
  return store()
    .prepare("SELECT id,payload FROM session WHERE phase='revoking' LIMIT 20")
    .all()
    .map((row) => ({ id: row.id, ...JSON.parse(row.payload) }));
}
export function acknowledge(id) {
  store()
    .prepare("DELETE FROM session WHERE id=? AND phase='revoking'")
    .run(id);
}
