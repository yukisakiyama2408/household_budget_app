import type { NextRequest } from "next/server";
import { updateSession } from "@/utils/supabase/proxy";

export async function proxy(request: NextRequest) {
  return updateSession(request);
}

export const config = {
  matcher: [
    "/((?!api/cron|api/mcp$|\\.well-known/oauth-protected-resource(?:/|$)|_next/static|_next/image|favicon.ico|manifest\\.webmanifest$|sw\\.js$|transactions/import/share$|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)",
  ],
};
