import { getMcpConfig } from "@/lib/mcp/config";

export async function GET(_request: Request, { params }: { params: Promise<{ path?: string[] }> }) {
  const config = getMcpConfig();
  const path = (await params).path?.join("/");
  if (!config || (path && path !== "api/mcp")) return new Response(null, { status: 404 });

  return Response.json({
    resource: config.resource.href,
    authorization_servers: [config.issuer],
    bearer_methods_supported: ["header"],
    resource_name: "マネメモ",
  }, { headers: { "Cache-Control": "no-store" } });
}
