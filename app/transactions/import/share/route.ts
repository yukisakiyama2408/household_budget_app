export function POST(request: Request) {
  // The service worker normally receives this request directly.
  return Response.redirect(new URL("/transactions/import?shared=unavailable", request.url), 303);
}
