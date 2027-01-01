import BoardGuidePage from "../../[code]/games/[slug]/page";

export default async function Page({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  return <BoardGuidePage params={Promise.resolve({ code: "area", slug })} />;
}
