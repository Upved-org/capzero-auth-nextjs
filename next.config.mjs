export default {
  experimental: { authInterrupts: true },
  logging: { incomingRequests: false },
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "Referrer-Policy", value: "strict-origin" },
          { key: "X-Content-Type-Options", value: "nosniff" },
        ],
      },
      {
        source: "/account",
        headers: [{ key: "Cache-Control", value: "private, no-store" }],
      },
    ];
  },
};
