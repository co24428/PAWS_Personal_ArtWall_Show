import { isUuid } from "@/lib/parse";
import { setReaction } from "@/lib/reactions";
import { getCurrentUser } from "@/lib/session";
import type { ReactionKind } from "@/lib/types";

const KINDS: readonly unknown[] = ["like", "save", "repost"] satisfies ReactionKind[];

export async function PUT(request: Request, { params }: RouteContext<"/api/artworks/[id]/reactions">) {
  const user = await getCurrentUser();
  if (!user) return Response.json({ error: "다시 입장해 주세요." }, { status: 401 });
  const { id } = await params;
  const body = await request.json().catch(() => null);
  if (!isUuid(id) || !KINDS.includes(body?.kind) || typeof body.on !== "boolean") {
    return Response.json({ error: "잘못된 요청이에요." }, { status: 400 });
  }
  const reactions = await setReaction(user.id, id, body.kind, body.on);
  return reactions ? Response.json(reactions) : Response.json({ error: "반응을 남길 수 없는 그림이에요." }, { status: 404 });
}
