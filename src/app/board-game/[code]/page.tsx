import { notFound } from "next/navigation";
import { TablePinUnlock } from "@/components/table/TablePinUnlock";
import { BoardTable } from "@/components/table/BoardTable";
import { loadBoard } from "@/lib/board-session";
import { getBoardGameGuideData } from "@/lib/api";

export default async function Page({ params }: { params: Promise<{ code: string }> }) {
  const { code } = await params;
  if (code !== "area" && !/^(0|[1-9]\d{0,9})$/.test(code)) notFound();
  const session = await loadBoard(code);
  return (
    <div className="flex min-h-dvh flex-col">
      {session ? (
        <BoardTable
          key={session.scope}
          code={code}
          session={session}
          games={await getBoardGameGuideData()}
        />
      ) : (
        <TablePinUnlock tableCode={code} board />
      )}
    </div>
  );
}
