import BoardRoomPage from "./[code]/page";

export default function Page() {
  return <BoardRoomPage params={Promise.resolve({ code: "area" })} />;
}
