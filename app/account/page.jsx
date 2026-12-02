import { unauthorized } from "next/navigation";
import { read } from "../../lib/session.js";
import { identity } from "../../lib/api.js";
export const dynamic = "force-dynamic";
export default async function Account() {
  const session = await read("active");
  const customer = session && (await identity(session.access));
  if (!customer || customer.subject !== session.subject) unauthorized();
  return (
    <main>
      <h1>Your account</h1>
      <p>
        Signed in as <code>{customer.subject}</code>.
      </p>
      <p>
        <a href="/api/me">Call the protected API</a>
      </p>
      <form action="/refresh" method="post">
        <button>Refresh session</button>
      </form>
      <form action="/logout" method="post">
        <button>Sign out</button>
      </form>
    </main>
  );
}
