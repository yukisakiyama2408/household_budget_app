import { redirect } from "next/navigation";
import { getMcpConfig, isMcpCallback, isUuid } from "@/lib/mcp/config";
import { createClient } from "@/utils/supabase/server";

async function loadConsent(authorizationId: string) {
  const config = getMcpConfig();
  if (!config || !isUuid(authorizationId)) return null;
  const client = await createClient();
  const { data: session } = await client.auth.getClaims();
  if (session?.claims.sub !== config.ownerId) return null;

  const { data } = await client.auth.oauth.getAuthorizationDetails(authorizationId);
  if (!data) return null;
  if ("redirect_url" in data) {
    return isMcpCallback(data.redirect_url, config.callback) ? { kind: "redirect" as const, url: data.redirect_url } : null;
  }
  if (data.client.id !== config.clientId || data.user.id !== config.ownerId ||
    !isMcpCallback(data.redirect_uri, config.callback)) return null;
  return { kind: "request" as const, client, config };
}

async function decide(authorizationId: string, formData: FormData) {
  "use server";
  const consent = await loadConsent(authorizationId);
  if (consent?.kind === "redirect") redirect(consent.url);
  if (!consent) redirect("/oauth/consent");
  const decision = formData.get("decision");
  if (decision !== "approve" && decision !== "deny") redirect("/oauth/consent");
  const { data } = decision === "approve"
    ? await consent.client.auth.oauth.approveAuthorization(authorizationId, { skipBrowserRedirect: true })
    : await consent.client.auth.oauth.denyAuthorization(authorizationId, { skipBrowserRedirect: true });
  if (data && isMcpCallback(data.redirect_url, consent.config.callback)) redirect(data.redirect_url);
  redirect("/oauth/consent");
}

export default async function ConsentPage({ searchParams }: { searchParams: Promise<{ authorization_id?: string }> }) {
  const { authorization_id: id } = await searchParams;
  const authorizationId = typeof id === "string" ? id : "";
  const consent = await loadConsent(authorizationId);
  if (consent?.kind === "redirect") redirect(consent.url);

  return (
    <main className="mx-auto max-w-lg px-4 py-8">
      <div className="space-y-4 rounded-xl border bg-white p-6">
        <h1 className="text-xl font-bold text-gray-950">マネメモとChatGPTを接続</h1>
        {consent ? (
          <>
            <p className="text-sm leading-relaxed text-gray-700">
              接続すると、ChatGPTから取引・収支・予算・目標・振り返りを参照できるようになります。アクセスは読み取り専用です。
            </p>
            <form action={decide.bind(null, authorizationId)} className="flex flex-wrap gap-3">
              <button name="decision" value="approve" className="min-h-11 rounded-md bg-indigo-600 px-4 text-sm font-semibold text-white">読み取りを許可する</button>
              <button name="decision" value="deny" className="min-h-11 rounded-md border px-4 text-sm font-semibold">キャンセル</button>
            </form>
          </>
        ) : <p role="alert" className="text-sm text-gray-700">接続の申請を確認できませんでした。ChatGPTからもう一度お試しください。</p>}
      </div>
    </main>
  );
}
