import { db } from "@/lib/db";
import { isUuid } from "@/lib/parse";
import { getCurrentUser } from "@/lib/session";
import { imagePath, isImageKind, storage } from "@/lib/storage";

// Vercel 함수의 요청 본문 제한(4.5MB)보다 작게 둔다. 브라우저가 이보다 작게 압축해서 보낸다.
const MAX_BYTES = 4_300_000;

export async function PUT(request: Request, { params }: RouteContext<"/api/uploads/[id]/[kind]">) {
  const user = await getCurrentUser();
  if (!user) return Response.json({ error: "다시 입장해 주세요." }, { status: 401 });
  const { id, kind } = await params;
  // rev가 있으면 이미 있는 내 그림을 다시 편집한 결과다. 원본은 바꿀 수 없다.
  const rev = new URL(request.url).searchParams.get("rev");
  if (!isUuid(id) || !isImageKind(kind) || (rev !== null && (!isUuid(rev) || kind === "original"))) return Response.json({ error: "잘못된 요청이에요." }, { status: 400 });
  if (Number(request.headers.get("content-length")) > MAX_BYTES) return Response.json({ error: "파일이 너무 커요." }, { status: 413 });

  const data = new Uint8Array(await request.arrayBuffer());
  if (data.byteLength > MAX_BYTES) return Response.json({ error: "파일이 너무 커요." }, { status: 413 });
  if (data[0] !== 0xff || data[1] !== 0xd8 || data[2] !== 0xff) return Response.json({ error: "JPEG 이미지가 아니에요." }, { status: 415 });

  const [existing] = await db()<{ userId: string; rev: string | null }[]>`
    select user_id as "userId", image_rev as "rev" from artworks where id = ${id}`;
  if (rev) {
    if (existing?.userId !== user.id) return Response.json({ error: "수정할 그림을 찾을 수 없어요." }, { status: 404 });
    if (existing.rev === rev) return Response.json({ error: "이미 저장된 편집이에요." }, { status: 409 });
  } else if (existing) return Response.json({ error: "이미 저장된 그림이에요." }, { status: 409 });
  await storage().put(imagePath(user.id, id, kind, rev), data);
  return new Response(null, { status: 204 });
}
