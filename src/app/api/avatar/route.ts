import { randomUUID } from "node:crypto";
import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { getCurrentUser } from "@/lib/session";
import { avatarPath, storage } from "@/lib/storage";

const MAX_BYTES = 1_000_000;
const unauthorized = () => Response.json({ error: "다시 입장해 주세요." }, { status: 401 });

/** 새 버전으로 바꾸고 이전 파일을 지운다. */
async function replaceAvatar(userId: string, rev: string | null) {
  const [old] = await db()<{ rev: string | null }[]>`
    update users u set avatar_rev = ${rev}
    from (select id, avatar_rev from users where id = ${userId} for update) o
    where u.id = o.id returning o.avatar_rev as "rev"`;
  if (old?.rev) {
    await storage().remove([avatarPath(userId, old.rev)]).catch((e) => console.error("이전 프로필 사진 정리 실패", userId, e));
  }
  revalidatePath("/", "layout");
}

export async function PUT(request: Request) {
  const user = await getCurrentUser();
  if (!user) return unauthorized();
  if (Number(request.headers.get("content-length")) > MAX_BYTES) return Response.json({ error: "파일이 너무 커요." }, { status: 413 });
  const data = new Uint8Array(await request.arrayBuffer());
  if (data.byteLength > MAX_BYTES) return Response.json({ error: "파일이 너무 커요." }, { status: 413 });
  if (data[0] !== 0xff || data[1] !== 0xd8 || data[2] !== 0xff) return Response.json({ error: "JPEG 이미지가 아니에요." }, { status: 415 });

  const rev = randomUUID();
  await storage().put(avatarPath(user.id, rev), data);
  await replaceAvatar(user.id, rev);
  return new Response(null, { status: 204 });
}

export async function DELETE() {
  const user = await getCurrentUser();
  if (!user) return unauthorized();
  await replaceAvatar(user.id, null);
  return new Response(null, { status: 204 });
}
