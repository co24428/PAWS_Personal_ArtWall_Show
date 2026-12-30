import { db } from "@/lib/db";
import { isUuid } from "@/lib/parse";
import { getCurrentUser } from "@/lib/session";
import { refPath, storage } from "@/lib/storage";

/** 레퍼런스와 과정 사진은 그림과 같은 사람에게만 보인다. 레퍼런스를 나만 보기로 두면 주인에게만 보인다. */
export async function GET(_: Request, { params }: RouteContext<"/img/[id]/ref/[refId]">) {
  const user = await getCurrentUser();
  if (!user) return new Response(null, { status: 401 });
  const { id, refId } = await params;
  if (!isUuid(id) || !isUuid(refId)) return new Response(null, { status: 404 });
  const [artwork] = await db()<{ userId: string }[]>`
    select a.user_id as "userId" from artworks a join artwork_refs f on f.artwork_id = a.id
    where a.id = ${id} and f.id = ${refId} and ((a.is_public and (f.kind = 'step' or not a.refs_private)) or a.user_id = ${user.id})`;
  const body = artwork ? await storage().get(refPath(artwork.userId, id, refId)) : null;
  if (!body) return new Response(null, { status: 404 });
  return new Response(body, {
    headers: { "content-type": "image/jpeg", "x-content-type-options": "nosniff", "cache-control": "private, max-age=300", vary: "Cookie" },
  });
}
