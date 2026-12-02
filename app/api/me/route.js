import { identity } from "../../../lib/api.js";
import { read } from "../../../lib/session.js";
import { refused } from "../../../lib/responses.js";

export const dynamic = "force-dynamic";
export async function GET(request) {
  const authorization = request.headers.get("authorization");
  const session = authorization === null ? await read("active") : null;
  const token =
    authorization === null
      ? session?.access
      : /^Bearer ([^\s,]+)$/i.exec(authorization)?.[1];
  const customer = token && (await identity(token));
  if (!customer || (session && session.subject !== customer.subject))
    return refused();
  return Response.json(customer, {
    headers: { "cache-control": "no-store", vary: "Cookie, Authorization" },
  });
}
