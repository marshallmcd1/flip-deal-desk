export function getAdminTokenFromRequest(request: Request) {
  const headerToken = request.headers.get("x-admin-token");
  if (headerToken) return headerToken;
  const auth = request.headers.get("authorization");
  if (auth?.toLowerCase().startsWith("bearer ")) {
    return auth.slice(7).trim();
  }
  return "";
}

export function isAdminRequest(request: Request) {
  const expected = process.env.ADMIN_TOKEN;
  if (!expected) return false;
  const provided = getAdminTokenFromRequest(request);
  return Boolean(provided) && provided === expected;
}

export function unauthorized() {
  return Response.json({ error: "Unauthorized" }, { status: 401 });
}

export function dbUnavailable() {
  return Response.json(
    { error: "Database is not configured" },
    { status: 503 },
  );
}
