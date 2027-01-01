import { notFound, redirect } from "next/navigation";
import { BoardGameGuideDetail } from "@/components/table/BoardGameGuideDetail";
import { getBoardGameGuideBySlug } from "@/lib/api";
import { loadBoard } from "@/lib/board-session";

export default async function Page({
  params,
}: {
  params: Promise<{ code: string; slug: string }>;
}) {
  const { code, slug } = await params;
  if (code !== "area" && !/^\d{1,10}$/.test(code)) notFound();
  const boardPath = code === "area" ? "board-game" : "board-game/" + code;
  if (!(await loadBoard(code))) redirect("/" + boardPath);
  const game = await getBoardGameGuideBySlug(slug);
  if (!game) notFound();
  return <BoardGameGuideDetail game={game} tableCode={boardPath} />;
}
