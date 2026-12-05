export default function Unauthorized() {
  return (
    <main>
      <h1>Access denied</h1>
      <form action="/refresh" method="post">
        <button>Refresh session</button>
      </form>
      <form action="/logout" method="post">
        <button>Sign out</button>
      </form>
      <form action="/login" method="post">
        <button>Sign in again</button>
      </form>
    </main>
  );
}
