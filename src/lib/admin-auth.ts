import { auth } from "@/auth";
import { jsonError } from "@/lib/http";

export type AdminContext = {
  actor: string;
  authType: "session" | "bearer";
};

export async function requireAdmin(request: Request): Promise<AdminContext | Response> {
  const session = await auth();
  if (session?.user?.email) {
    return {
      actor: `admin:${session.user.email}`,
      authType: "session"
    };
  }

  const configuredToken = process.env.ADMIN_TOKEN;
  const authHeader = request.headers.get("authorization");
  if (configuredToken && authHeader?.startsWith("Bearer ")) {
    const token = authHeader.slice("Bearer ".length).trim();
    if (token === configuredToken) {
      return {
        actor: "admin:bearer",
        authType: "bearer"
      };
    }
    return jsonError("Invalid bearer token", 401);
  }

  return jsonError("Unauthorized", 401);
}
