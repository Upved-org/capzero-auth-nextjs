export default function Home() {
  return (
    <main>
      <h1>Customer sign-in</h1>
      <p>Sign in to see the identity returned by this app’s protected API.</p>
      <form action="/login" method="post">
        <button>Sign in</button>
      </form>
    </main>
  );
}
