import type { NextConfig } from "next";

const config: NextConfig = {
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
