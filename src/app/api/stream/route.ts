import { listRandom, parseFilter } from "@/lib/artworks";
import { getCurrentUser } from "@/lib/session";
import { parseTopic } from "@/lib/topics";

/** 홈에 흐르는 그림. 부를 때마다 무작위로 섞인 묶음을 돌려준다. */
export async function GET(request: Request) {
  const user = await getCurrentUser();
  if (!user) return Response.json({ error: "다시 입장해 주세요." }, { status: 401 });
  const params = new URL(request.url).searchParams;
  return Response.json(await listRandom(user.id, parseFilter(params), parseTopic(params.get("topic"))), {
    headers: { "cache-control": "no-store" },
  });
}
