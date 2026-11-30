import { getSessionUser } from "@/lib/session";
import { jsonData, jsonError } from "@/lib/api";

export const runtime = "nodejs";

export async function GET() {
  const user = await getSessionUser();
  if (!user) return jsonError(401, "NO_SESSION", "Sin sesión activa.");
  return jsonData({ id: user.id, name: user.name, email: user.email, role: user.role });
}
