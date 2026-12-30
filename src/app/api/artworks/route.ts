import { listArtworks, parseFilter } from "@/lib/artworks";
import { getCurrentUser } from "@/lib/session";

/** 목록을 끝까지 내렸을 때 다음 묶음을 불러온다. */
export async function GET(request: Request) {
  const user = await getCurrentUser();
  if (!user) return Response.json({ error: "다시 입장해 주세요." }, { status: 401 });
  const params = new URL(request.url).searchParams;
  // 관심은 본인 것만 볼 수 있다
  const reposter = params.get("reposts");
  const reactedBy = params.has("saved") ? { publicId: user.publicId, kind: "save" as const }
    : reposter ? { publicId: reposter, kind: "repost" as const } : undefined;
  return Response.json(
    await listArtworks(user.id, {
      ownerPublicId: params.get("user") ?? undefined,
      reactedBy,
      filter: parseFilter(params),
      cursor: params.get("cursor"),
    }),
  );
}
