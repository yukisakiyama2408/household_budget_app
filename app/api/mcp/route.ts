import { WebStandardStreamableHTTPServerTransport } from "@modelcontextprotocol/sdk/server/webStandardStreamableHttp.js";
import { createClient } from "@supabase/supabase-js";
import { getMcpConfig, mcpReaderRole } from "@/lib/mcp/config";
import { createManememoMcpServer } from "@/lib/mcp/server";
import type { Database } from "@/types/database";

const privateHeaders = { "Cache-Control": "no-store" };

async function handleRequest(request: Request) {
  const config = getMcpConfig();
  if (!config) return new Response(null, { status: 404, headers: privateHeaders });

  const origin = request.headers.get("origin");
  if (origin && origin !== config.resource.origin && origin !== config.callback.origin) {
    return new Response(null, { status: 403, headers: privateHeaders });
  }

  const token = request.headers.get("authorization")?.match(/^Bearer ([\w.-]+)$/i)?.[1];
  const unauthorized = () => new Response(null, {
    status: 401,
    headers: { ...privateHeaders, "WWW-Authenticate": `Bearer resource_metadata="${config.metadataUrl.href}"` },
  });
  if (!token) return unauthorized();

  const client = createClient<Database>(config.supabaseUrl, config.supabaseKey, {
    auth: { autoRefreshToken: false, persistSession: false, detectSessionInUrl: false },
    global: {
      headers: { Authorization: `Bearer ${token}` },
      fetch: (input, init) => fetch(input, { ...init, cache: "no-store" }),
    },
  });
  const { data } = await client.auth.getClaims(token);
  const claims = data?.claims;
  const audience = claims?.aud;
  const audienceMatches = Array.isArray(audience)
    ? audience.includes(config.resource.href)
    : audience === config.resource.href;
  if (!claims || claims.iss !== config.issuer || !audienceMatches || claims.role !== mcpReaderRole ||
    claims.sub !== config.ownerId || claims.client_id !== config.clientId || claims.is_anonymous !== false) {
    return unauthorized();
  }

  if (request.method !== "POST") {
    return new Response(null, { status: 405, headers: { ...privateHeaders, Allow: "POST" } });
  }
  const server = createManememoMcpServer(client);
  const transport = new WebStandardStreamableHTTPServerTransport({ enableJsonResponse: true });
  try {
    await server.connect(transport);
    const response = await transport.handleRequest(request);
    const headers = new Headers(response.headers);
    headers.set("Cache-Control", "no-store");
    return new Response(response.body, { status: response.status, headers });
  } finally {
    await server.close();
  }
}

export { handleRequest as POST, handleRequest as GET, handleRequest as DELETE };
