import "server-only";
import type postgres from "postgres";
import { db } from "./db";
import type { Doodle, GuestEntry } from "./types";
import { canSee } from "./walls";

const MAX_PER_PERSON = 20;

/** 최근 100개. 전시를 볼 수 있는지는 부르는 쪽에서 확인한다. */
export async function listGuestbook(viewerId: string, wallId: string): Promise<GuestEntry[]> {
  return db()<GuestEntry[]>`
    select g.id, g.body, g.doodle, to_json(g.created_at) as "createdAt",
      json_build_object('publicId', u.public_id, 'nickname', u.nickname, 'avatar', u.avatar_rev) as person,
      g.user_id = ${viewerId} or w.user_id = ${viewerId} as "canDelete"
    from guestbook g join users u on u.id = g.user_id join walls w on w.id = g.wall_id
    where g.wall_id = ${wallId} order by g.created_at desc, g.id limit 100`;
}

/** 볼 수 있는 전시에만 남길 수 있다. 남기지 못하면 이유를 돌려준다. */
export async function addGuestEntry(userId: string, wallId: string, body: string | null, doodle: Doodle | null): Promise<string | undefined> {
  return db().begin(async (sql) => {
    // 같은 사람이 동시에 보내도 개수 제한을 넘지 못하게 사람 단위로 줄을 세운다
    await sql`select 1 from users where id = ${userId} for update`;
    const [wall] = await sql<{ mine: number }[]>`
      select (select count(*)::int from guestbook g where g.wall_id = w.id and g.user_id = ${userId}) as mine
      from walls w left join libraries l on l.id = w.library_id where w.id = ${wallId} and ${canSee(userId)}`;
    if (!wall) return "전시를 찾을 수 없어요.";
    if (wall.mine >= MAX_PER_PERSON) return `한 전시에는 ${MAX_PER_PERSON}개까지 남길 수 있어요.`;
    await sql`insert into guestbook (wall_id, user_id, body, doodle) values (${wallId}, ${userId}, ${body}, ${doodle && sql.json(doodle as postgres.JSONValue)})`;
  });
}

export async function removeGuestEntry(userId: string, id: string): Promise<boolean> {
  const removed = await db()`
    delete from guestbook g using walls w where g.id = ${id} and w.id = g.wall_id and (g.user_id = ${userId} or w.user_id = ${userId})`;
  return removed.count > 0;
}
