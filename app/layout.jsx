export const metadata = {
  title: "CapZero Auth · Next.js quickstart",
  referrer: "strict-origin",
};
export default function Layout({ children }) {
  return (
    <html lang="en">
      <body
        style={{
          fontFamily: "system-ui, sans-serif",
          maxWidth: "40rem",
          margin: "4rem auto",
          padding: "0 1rem",
        }}
      >
        {children}
      </body>
    </html>
  );
}
