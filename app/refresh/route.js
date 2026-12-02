import { rotate } from "../../lib/oidc.js";
import { read, transition, finishRefresh } from "../../lib/session.js";
import { go, localPost, refused } from "../../lib/responses.js";
import { publicSettings } from "../../lib/settings.js";

export async function POST(request) {
  if (!localPost(request)) return refused(403);
  const session = await read("active");
  if (!session || !transition(session.id, "active", "refreshing"))
    return refused();
  try {
    const tokens = await rotate(session);
    if (!finishRefresh(session.id, tokens)) return refused();
    return go(publicSettings().origin + "/account");
  } catch {
    transition(session.id, "refreshing", "revoking");
    return refused();
  }
}
