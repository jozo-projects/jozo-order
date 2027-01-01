import "server-only";
import { cookies } from "next/headers";
import { getServerApiBase } from "./coffee-upstream";
import type { MenuItem } from "@/types";

export const boardCookie = "jozo_board_access";
export type BoardReceipt = {
  id: string;
  status: "pending" | "served" | "cancelled" | "check";
  items: { name: string; quantity: number; price: number; note?: string }[];
  totalAmount: number;
};
export type BoardSession = {
  scope: string;
  roomName: string;
  items: MenuItem[];
  history: BoardReceipt[];
};

export async function boardFetch(code: string, action: string, body?: unknown) {
  const token = (await cookies()).get(boardCookie)?.value;
  const base = getServerApiBase();
  if (!base || (code !== "area" && !/^\d{1,10}$/.test(code))) return new Response(null, { status: 404 });
  return fetch(`${base}/client/board-game/${code}/${action}`, {
    cache: "no-store",
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: "Bearer " + token } : {}),
    },
    ...(body === undefined ? {} : { method: "POST", body: JSON.stringify(body) }),
  });
}

export async function loadBoard(code: string) {
  if (!(await cookies()).has(boardCookie)) return null;
  const response = await boardFetch(code, "me");
  if (response.status === 401) return null;
  if (!response.ok) throw new Error("Không tải được thực đơn");
  return (await response.json()) as BoardSession;
}
