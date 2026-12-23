import { listArtworks, parseFilter } from "@/lib/artworks";
import { getCurrentUser } from "@/lib/session";

/** 목록을 끝까지 내렸을 때 다음 묶음을 불러온다. */
export async function GET(request: Request) {
  const user = await getCurrentUser();
  if (!user) return Response.json({ error: "다시 입장해 주세요." }, { status: 401 });
  const params = new URL(request.url).searchParams;
  return Response.json(
    await listArtworks(user.id, {
      ownerPublicId: params.get("user") ?? undefined,
      filter: parseFilter(params),
      cursor: params.get("cursor"),
    }),
  );
}
