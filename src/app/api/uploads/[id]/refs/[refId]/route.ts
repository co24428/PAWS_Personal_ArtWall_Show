import { db } from "@/lib/db";
import { readJpeg } from "@/lib/jpeg-body";
import { isUuid } from "@/lib/parse";
import { getCurrentUser } from "@/lib/session";
import { refPath, storage } from "@/lib/storage";

/** 레퍼런스 사진을 올린다. 그림을 저장하기 전에도, 이미 올린 내 그림에도 쓸 수 있다. */
export async function PUT(request: Request, { params }: RouteContext<"/api/uploads/[id]/refs/[refId]">) {
  const user = await getCurrentUser();
  if (!user) return Response.json({ error: "다시 입장해 주세요." }, { status: 401 });
  const { id, refId } = await params;
  if (!isUuid(id) || !isUuid(refId)) return Response.json({ error: "잘못된 요청이에요." }, { status: 400 });
  const data = await readJpeg(request, 2_500_000);
  if (data instanceof Response) return data;

  const [artwork] = await db()<{ userId: string; exists: boolean }[]>`
    select a.user_id as "userId", exists (select 1 from artwork_refs where artwork_id = a.id and id = ${refId}) as exists
    from artworks a where a.id = ${id}`;
  if (artwork && artwork.userId !== user.id) return Response.json({ error: "수정할 그림을 찾을 수 없어요." }, { status: 404 });
  if (artwork?.exists) return Response.json({ error: "이미 저장된 레퍼런스예요." }, { status: 409 });
  await storage().put(refPath(user.id, id, refId), data);
  return new Response(null, { status: 204 });
}
