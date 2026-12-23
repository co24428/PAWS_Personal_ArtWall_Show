import { parseWall } from "@/lib/parse";
import { getCurrentUser } from "@/lib/session";
import { saveWall } from "@/lib/walls";

export async function PUT(request: Request) {
  const user = await getCurrentUser();
  if (!user) return Response.json({ error: "다시 입장해 주세요." }, { status: 401 });
  const wall = parseWall(await request.json().catch(() => null));
  if (!wall) return Response.json({ error: "저장할 수 없는 배치예요." }, { status: 400 });
  await saveWall(user.id, wall);
  return new Response(null, { status: 204 });
}
