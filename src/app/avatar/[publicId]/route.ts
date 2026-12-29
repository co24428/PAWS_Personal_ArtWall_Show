import { db } from "@/lib/db";
import { getCurrentUser } from "@/lib/session";
import { avatarPath, storage } from "@/lib/storage";

/** 프로필 사진은 입장한 사람 누구나 볼 수 있다. */
export async function GET(_: Request, { params }: RouteContext<"/avatar/[publicId]">) {
  if (!(await getCurrentUser())) return new Response(null, { status: 401 });
  const [owner] = await db()<{ id: string; rev: string | null }[]>`
    select id, avatar_rev as "rev" from users where public_id = ${(await params).publicId}`;
  const body = owner?.rev ? await storage().get(avatarPath(owner.id, owner.rev)) : null;
  if (!body) return new Response(null, { status: 404 });
  return new Response(body, {
    headers: {
      "content-type": "image/jpeg", "x-content-type-options": "nosniff",
      "cache-control": "private, max-age=86400", vary: "Cookie", // 사진을 바꾸면 주소의 v도 바뀐다
    },
  });
}
