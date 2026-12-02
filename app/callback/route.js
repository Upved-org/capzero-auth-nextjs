import { redeem } from "../../lib/oidc.js";
import { consumeStart, save } from "../../lib/session.js";
import { go, refused } from "../../lib/responses.js";
import { publicSettings } from "../../lib/settings.js";

export async function GET(request) {
  const start = await consumeStart();
  if (!start) return refused();
  try {
    const settings = publicSettings();
    const address = new URL(settings.callback);
    address.search = new URL(request.url).search;
    await save("active", await redeem(address, start), 8 * 3600);
    return go(settings.origin + "/account");
  } catch {
    return refused();
  }
}
