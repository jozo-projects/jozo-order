"use client";
import { useEffect, useMemo, useState } from "react";
import { TableAppShell } from "./TableAppShell";
import type { BoardSession } from "@/lib/board-session";
import type { BoardGameGuideItem } from "@/types";
import { formatPrice } from "@/lib/utils";
import { MenuCart, readAttempt, forgetAttempt } from "@/stores/menuCart";
import { createMenuCart } from "@/stores/useCoffeeCartStore";

export function BoardTable({
  session,
  code,
  games,
}: {
  session: BoardSession;
  code: string;
  games: BoardGameGuideItem[];
}) {
  const [store] = useState(createMenuCart);
  const availableItems = useMemo(
    () => session.items.filter((item) => item.isAvailable),
    [session.items],
  );
  const [history, setHistory] = useState(session.history);
  const [offline, setOffline] = useState(false);
  const base = "/api/client/board-game/" + code + "/";
  const path = code === "area" ? "/board-game" : "/board-game/" + code;
  useEffect(() => {
    const attempt = readAttempt(session.scope);
    if (attempt) store.setState({ lines: attempt.cart.lines });
    let stopped = false;
    const refresh = async () => {
      try {
        const res = await fetch(base + "history", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ scope: session.scope }),
        });
        if (stopped) return;
        if (res.status === 401) {
          location.replace(path);
          return;
        }
        if (!res.ok) throw new Error();
        const data = await res.json();
        if (!stopped) {
          setHistory(data.history);
          setOffline(false);
        }
      } catch {
        if (!stopped) setOffline(true);
      }
    };
    const timer = setInterval(refresh, 10000);
    window.addEventListener("focus", refresh);
    return () => {
      stopped = true;
      clearInterval(timer);
      window.removeEventListener("focus", refresh);
    };
  }, [base, path, session.scope, store]);
  const orders = (
    <section className="space-y-3 p-4">
      <h2 className="font-semibold">Đơn của bàn</h2>
      {offline && <p role="status">Chưa cập nhật được trạng thái.</p>}
      {!history.length && <p>Bàn chưa gọi món.</p>}
      {history.map((order) => (
        <article key={order.id} className="space-y-2 rounded-xl border p-4 text-sm">
          <strong className="text-primary">
            {
              {
                pending: "Đang chờ phục vụ",
                served: "Đã phục vụ",
                cancelled: "Đã hủy · không tính tiền",
                check: "Vui lòng hỏi nhân viên",
              }[order.status]
            }
          </strong>
          {order.items.map((item, i) => (
            <div key={i} className="flex justify-between gap-3">
              <div className="min-w-0 break-words">
                {item.quantity} × {item.name}
                <p className="text-xs text-muted-foreground">{item.note}</p>
              </div>
              <span>{formatPrice(item.quantity * item.price)}</span>
            </div>
          ))}
          <p className="border-t pt-2 text-right font-semibold">
            {formatPrice(order.totalAmount)}
          </p>
        </article>
      ))}
    </section>
  );
  return (
    <>
      <header className="flex items-center justify-between border-b px-4 py-3">
        <div>
          <h1 className="font-semibold">{session.roomName}</h1>
          <p className="text-xs text-muted-foreground">Khu Board Game</p>
        </div>
        <button
          className="text-sm text-primary"
          onClick={async () => {
            try {
              const res = await fetch(base + "logout", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ scope: session.scope }),
              });
              if (res.ok || res.status === 401 || res.status === 409) {
                forgetAttempt(session.scope);
                location.replace(path);
              } else setOffline(true);
            } catch {
              setOffline(true);
            }
          }}
        >
          Rời bàn
        </button>
      </header>
      <MenuCart.Provider value={store}>
        <TableAppShell
          tableCode={code}
          items={session.items}
          coffeeMe={null}
          boardGames={games}
          board={{
            scope: session.scope,
            orders,
            pending: history.filter((r) => r.status === "pending").length,
          }}
          categories={["drink", "snack"]
            .filter((id) => availableItems.some((i) => i.categoryId === id))
            .map((id, sortOrder) => ({
              id,
              slug: id,
              name: id === "drink" ? "Đồ uống" : "Đồ ăn",
              sortOrder,
            }))}
        />
      </MenuCart.Provider>
    </>
  );
}
