import { jsonData } from "@/lib/api";
import { clearSessionCookieOptions } from "@/lib/session";

export const runtime = "nodejs";

export async function POST() {
  const res = jsonData({ ok: true });
  const opts = clearSessionCookieOptions();
  res.cookies.set(opts.name, "", opts);
  return res;
}
