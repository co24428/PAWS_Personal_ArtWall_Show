import "server-only";
import { db } from "./db";
import type { ReactionKind, Reactions } from "./types";

/** 그림 a의 반응 수와 보는 사람이 남긴 반응. 관심 수는 아무에게도 알리지 않는다. */
export const reactionsJson = (viewerId: string) => db()`
  (select json_build_object(
    'likes', count(*) filter (where r.kind = 'like'), 'reposts', count(*) filter (where r.kind = 'repost'),
    'liked', coalesce(bool_or(r.kind = 'like' and r.user_id = ${viewerId}), false),
    'saved', coalesce(bool_or(r.kind = 'save' and r.user_id = ${viewerId}), false),
    'reposted', coalesce(bool_or(r.kind = 'repost' and r.user_id = ${viewerId}), false))
  from reactions r where r.artwork_id = a.id)`;

/** 볼 수 있는 그림에만 남길 수 있다. 내 그림에는 좋아요만 된다. 바뀐 반응을 돌려주고, 남길 수 없으면 null. */
export async function setReaction(userId: string, artworkId: string, kind: ReactionKind, on: boolean): Promise<Reactions | null> {
  const sql = db();
  const [allowed] = await sql`
    select 1 from artworks where id = ${artworkId}
      and case when user_id = ${userId} then ${kind} = 'like' else is_public end`;
  if (!allowed) return null;
  if (on) {
    await sql`insert into reactions (user_id, artwork_id, kind) values (${userId}, ${artworkId}, ${kind}) on conflict do nothing`;
  } else {
    await sql`delete from reactions where user_id = ${userId} and artwork_id = ${artworkId} and kind = ${kind}`;
  }
  const [row] = await sql<{ reactions: Reactions }[]>`
    select ${reactionsJson(userId)} as reactions from artworks a where a.id = ${artworkId}`;
  return row?.reactions ?? null;
}
