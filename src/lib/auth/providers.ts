import "server-only";

function credentials(clientId: string | undefined, clientSecret: string | undefined) {
  return clientId?.trim() && clientSecret?.trim()
    ? { clientId: clientId.trim(), clientSecret: clientSecret.trim() }
    : undefined;
}
export function socialProviders() {
  const google = credentials(process.env.GOOGLE_CLIENT_ID, process.env.GOOGLE_CLIENT_SECRET);
  const github = credentials(process.env.GITHUB_CLIENT_ID, process.env.GITHUB_CLIENT_SECRET);
  return { ...(github ? { github } : {}), ...(google ? { google } : {}) };
}
export function availableProviders() {
  const { google, github } = socialProviders();
  return { google: !!google, github: !!github };
}
