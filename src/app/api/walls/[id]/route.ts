import { isUuid, parseWall } from "@/lib/parse";
import { getCurrentUser } from "@/lib/session";
import { saveWall } from "@/lib/walls";

export async function PUT(request: Request, { params }: RouteContext<"/api/walls/[id]">) {
  const user = await getCurrentUser();
  if (!user) return Response.json({ error: "다시 입장해 주세요." }, { status: 401 });
  const { id } = await params;
  const wall = parseWall(await request.json().catch(() => null));
  if (!wall || !isUuid(id)) return Response.json({ error: "저장할 수 없는 배치예요." }, { status: 400 });
  if (!(await saveWall(user.id, id, wall))) return Response.json({ error: "전시를 찾을 수 없어요." }, { status: 404 });
  return new Response(null, { status: 204 });
}
