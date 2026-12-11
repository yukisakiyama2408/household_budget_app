import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import type { Database } from "@/types/database";
import { isSharedCsvToken } from "@/lib/import-csv-source";

export async function updateSession(request: NextRequest) {
  let response = NextResponse.next({ request });

  const supabase = createServerClient<Database>(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
    {
      cookies: {
        getAll: () => request.cookies.getAll(),
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value));
          response = NextResponse.next({ request });
          cookiesToSet.forEach(({ name, value, options }) =>
            response.cookies.set(name, value, options)
          );
        },
      },
    }
  );

  const { data } = await supabase.auth.getClaims();
  const isLoginPage = request.nextUrl.pathname === "/login";

  if (!data?.claims && !isLoginPage) {
    const url = request.nextUrl.clone();
    const shared = url.searchParams.get("shared");
    url.pathname = "/login";
    url.search = "";
    if (request.nextUrl.pathname === "/transactions/import" && isSharedCsvToken(shared)) {
      url.searchParams.set("shared", shared);
    }
    return NextResponse.redirect(url);
  }

  if (data?.claims && isLoginPage) {
    const url = request.nextUrl.clone();
    const shared = url.searchParams.get("shared");
    url.pathname = isSharedCsvToken(shared) ? "/transactions/import" : "/";
    url.search = "";
    if (isSharedCsvToken(shared)) url.searchParams.set("shared", shared);
    return NextResponse.redirect(url);
  }

  return response;
}
