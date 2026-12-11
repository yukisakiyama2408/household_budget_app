export const mcpReaderRole = "manememo_mcp_reader";

export function isUuid(value: unknown): value is string {
  return typeof value === "string" && /^[\da-f]{8}(?:-[\da-f]{4}){3}-[\da-f]{12}$/i.test(value);
}

export function getMcpConfig() {
  const resourceUrl = process.env.MANEMEMO_MCP_URL;
  const ownerId = process.env.MANEMEMO_MCP_OWNER_ID;
  const clientId = process.env.MANEMEMO_MCP_CLIENT_ID;
  const callbackUrl = process.env.MANEMEMO_MCP_CALLBACK_URL;
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  if (!resourceUrl || !isUuid(ownerId) || !isUuid(clientId) || !callbackUrl || !supabaseUrl || !supabaseKey) return null;

  try {
    const resource = new URL(resourceUrl);
    const callback = new URL(callbackUrl);
    if (resource.protocol !== "https:" || resource.pathname !== "/api/mcp" || resource.search || resource.hash ||
      resource.username || resource.password || callback.origin !== "https://chatgpt.com" || callback.search || callback.hash ||
      callback.username || callback.password) return null;
    return {
      resource,
      metadataUrl: new URL("/.well-known/oauth-protected-resource/api/mcp", resource),
      issuer: new URL("/auth/v1", supabaseUrl).href,
      ownerId,
      clientId,
      callback,
      supabaseUrl,
      supabaseKey,
    };
  } catch {
    return null;
  }
}

export function isMcpCallback(value: string, expected: URL) {
  try {
    const callback = new URL(value);
    return callback.origin === expected.origin && callback.pathname === expected.pathname &&
      !callback.username && !callback.password && !callback.hash;
  } catch {
    return false;
  }
}
