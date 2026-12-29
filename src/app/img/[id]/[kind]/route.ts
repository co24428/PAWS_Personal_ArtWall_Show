import { db } from "@/lib/db";
import { isUuid } from "@/lib/parse";
import { getCurrentUser } from "@/lib/session";
import { imagePath, isImageKind, storage } from "@/lib/storage";

const notFound = () => new Response(null, { status: 404 });

/** 권한을 확인하고 이미지를 내보낸다. 크롭 전 원본은 공개 그림이어도 주인만 볼 수 있다. */
export async function GET(_: Request, { params }: RouteContext<"/img/[id]/[kind]">) {
  const user = await getCurrentUser();
  if (!user) return new Response(null, { status: 401 });
  const { id, kind } = await params;
  if (!isUuid(id) || !isImageKind(kind)) return notFound();

  const [artwork] = await db()<{ userId: string; isPublic: boolean; rev: string | null }[]>`
    select user_id as "userId", is_public as "isPublic", image_rev as "rev" from artworks where id = ${id}`;
  if (!artwork) return notFound();
  if (artwork.userId !== user.id && (!artwork.isPublic || kind === "original")) return notFound();

  const body = await storage().get(imagePath(artwork.userId, id, kind, artwork.rev));
  if (!body) return notFound();
  return new Response(body, {
    headers: {
      "content-type": "image/jpeg",
      "x-content-type-options": "nosniff",
      // 비공개로 바꾼 그림이 오래 남지 않도록 짧게, 다른 계정으로 바꾸면 다시 확인하도록 쿠키별로 캐시한다
      "cache-control": "private, max-age=300",
      vary: "Cookie",
    },
  });
}
