import { boardCookie, boardFetch } from "@/lib/board-session";
import { NextResponse } from "next/server";

export async function POST(
  request: Request,
  { params }: { params: Promise<{ code: string; action: string }> },
) {
  const { code, action } = await params;
  if (
    !["unlock", "orders", "logout", "history"].includes(action) ||
    !request.headers.get("content-type")?.startsWith("application/json") ||
    request.headers.get("sec-fetch-site") === "cross-site"
  ) {
    return new Response(null, { status: 403 });
  }
  const body = await request.json().catch(() => null);
  const history = action === "history";
  const logout = action === "logout";
  const unlock = action === "unlock";
  const upstream = await boardFetch(
    code,
    history ? "me?history=1" : action,
    history ? undefined : (body ?? {}),
  );
  const data = await upstream.json().catch(() => null);
  const ok =
    upstream.ok &&
    (unlock
      ? /^[a-f0-9]{64}$/.test(data?.token ?? "")
      : history
        ? data?.scope === body?.scope && Array.isArray(data?.history)
        : data?.success === true);
  const status = ok ? 200 : upstream.ok ? (history ? 401 : 502) : upstream.status;
  const response = NextResponse.json(
    ok
      ? { success: true, history: history ? data.history : undefined }
      : {
          message:
            status === 429
              ? "Đã thử quá nhiều lần. Vui lòng đợi rồi thử lại hoặc liên hệ nhân viên."
              : unlock
                ? "PIN không đúng hoặc bàn chưa mở."
                : "Vui lòng kiểm tra món và thử lại.",
        },
    { status, headers: { "Cache-Control": "private, no-store" } },
  );
  if ((logout && (ok || status === 401)) || (ok && unlock)) {
    response.cookies.set(boardCookie, logout ? "" : data.token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      path: "/",
      maxAge: logout ? 0 : 28800,
    });
  }
  return response;
}
