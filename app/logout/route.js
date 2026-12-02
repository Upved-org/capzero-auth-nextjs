import { revoke, endAddress } from "../../lib/oidc.js";
import { read, transition, forget } from "../../lib/session.js";
import { go, localPost, refused } from "../../lib/responses.js";
import { publicSettings } from "../../lib/settings.js";

export async function POST(request) {
  if (!localPost(request)) return refused(403);
  const active = await read("active");
  if (active && !transition(active.id, "active", "revoking"))
    return refused(409);
  const session = await read("revoking");
  if (!session) {
    if (await read("refreshing")) return refused(409);
    return go(publicSettings().signedOut);
  }
  try {
    const destination = await endAddress(session.hint);
    await revoke(session);
    await forget(session.id);
    return go(destination);
  } catch {
    return new Response(
      "The local session has ended. Retry sign-out to finish revocation.",
      { status: 503, headers: { "cache-control": "no-store" } },
    );
  }
}
