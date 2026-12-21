import type { NextConfig } from "next";

const config: NextConfig = {
  devIndicators: false,
  agentRules: false,
  // Limit concurrent page workers on low-memory development machines.
  experimental: { cpus: 2, agentUpgrade: false },
};

export default config;
