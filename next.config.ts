import type { NextConfig } from "next";

const config: NextConfig = {
  serverExternalPackages: [
    "quickjs-emscripten-core",
    "@jitl/quickjs-singlefile-cjs-release-sync",
  ],
  poweredByHeader: false,
  turbopack: {
    root: process.cwd(),
    resolveAlias: {
      // sql.js ships a conditional Node loader alongside its browser build.
      fs: { browser: "./src/components/studio/no-filesystem.ts" },
    },
  },
  async headers() {
    const headers = [
      { key: "X-Content-Type-Options", value: "nosniff" },
      { key: "X-Frame-Options", value: "DENY" },
      { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
      { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
      {
        key: "Content-Security-Policy",
        value: "base-uri 'self'; form-action 'self'; frame-ancestors 'none'; object-src 'none'",
      },
    ];
    if (process.env.NEXT_PUBLIC_APP_URL?.startsWith("https://"))
      headers.push({ key: "Strict-Transport-Security", value: "max-age=31536000" });
    return [{ source: "/:path*", headers }];
  },
  // Bundle the selected Shiki grammars without a server dependency junction on Windows.
  transpilePackages: ["shiki"],
  devIndicators: false,
  agentRules: false,
  // Redirect before the proxy normalizes loopback IPs to localhost and loses the host change.
  async redirects() {
    if (
      process.env.NODE_ENV !== "development" ||
      process.env.BETTER_AUTH_URL !== "http://localhost:3000" ||
      (process.env.PORT && process.env.PORT !== "3000")
    )
      return [];
    return [
      {
        source: "/:path*",
        has: [{ type: "host", value: "127\\.0\\.0\\.1" }],
        destination: "http://localhost:3000/:path*",
        permanent: false,
      },
    ];
  },
  // Limit concurrent page workers on low-memory development machines.
  experimental: { cpus: 2, agentUpgrade: false },
};

export default config;
