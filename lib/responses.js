import { publicSettings } from "./settings.js";

export function localPost(request) {
  return request.headers.get("origin") === publicSettings().origin;
}
export function go(url) {
  return new Response(null, {
    status: 303,
    headers: {
      location: String(url),
      "cache-control": "no-store",
      "referrer-policy": "strict-origin",
    },
  });
}
export const refused = (status = 401) =>
  new Response("Access denied.", {
    status,
    headers: { "cache-control": "no-store" },
  });
