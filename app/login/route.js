import { after } from "next/server";
import { inspectIdentity } from "../../lib/api.js";
import { begin, revoke } from "../../lib/oidc.js";
import {
  acknowledge,
  pendingRevocations,
  read,
  save,
  transition,
} from "../../lib/session.js";
import { go, localPost, refused } from "../../lib/responses.js";
import { publicSettings } from "../../lib/settings.js";

export async function POST(request) {
  if (!localPost(request)) return refused(403);
  try {
    const active = await read("active");
    if (active) {
      const verified = await inspectIdentity(active.access);
      if (verified && verified.subject === active.subject)
        return go(publicSettings().origin + "/account");
    } else if (await read("refreshing")) {
      return refused(409);
    }
    const { address, transaction } = await begin();
    if (active && !transition(active.id, "active", "revoking")) return refused(409);
    await save("starting", transaction, 600);
    after(async () => {
      await Promise.allSettled(
        pendingRevocations().map(async (pending) => {
          await revoke(pending);
          acknowledge(pending.id);
        }),
      );
    });
    return go(address);
  } catch {
    return new Response(
      "Sign-in is unavailable. Check the application settings and try again.",
      { status: 503 },
    );
  }
}
