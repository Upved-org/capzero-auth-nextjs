import { after } from "next/server";
import { begin, revoke } from "../../lib/oidc.js";
import {
  acknowledge,
  pendingRevocations,
  read,
  save,
} from "../../lib/session.js";
import { go, localPost, refused } from "../../lib/responses.js";
import { publicSettings } from "../../lib/settings.js";

export async function POST(request) {
  if (!localPost(request)) return refused(403);
  if (await read("active")) return go(publicSettings().origin + "/account");
  try {
    after(async () => {
      await Promise.allSettled(
        pendingRevocations().map(async (pending) => {
          await revoke(pending);
          acknowledge(pending.id);
        }),
      );
    });
    const { address, transaction } = await begin();
    await save("starting", transaction, 600);
    return go(address);
  } catch {
    return new Response(
      "Sign-in is unavailable. Check the application settings and try again.",
      { status: 503 },
    );
  }
}
