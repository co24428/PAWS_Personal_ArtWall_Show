import "server-only";
import { db } from "./db";
import type { ArtworkThumb, Wall, WallItem } from "./types";

type WallRow = Omit<Wall, "items"> & { id: string };

/** 유저의 아트월과 걸린 그림. 비공개 그림은 주인에게만 보인다. MVP에서는 가장 먼저 만든 벽 하나만 쓴다. */
export async function findWall(
  viewerId: string,
  ownerPublicId: string,
): Promise<{ wall: Wall; artworks: ArtworkThumb[] } | null> {
  const sql = db();
  const [row] = await sql<WallRow[]>`
    select w.id, w.width, w.height, w.background, w.mode, w.grid_cols as "gridCols", w.grid_margin as "gridMargin"
    from walls w join users u on u.id = w.user_id
    where u.public_id = ${ownerPublicId} order by w.created_at limit 1`;
  if (!row) return null;
  const { id, ...wall } = row;
  const rows = await sql<(WallItem & { artwork: ArtworkThumb })[]>`
    select i.artwork_id as "artworkId", i.x, i.y, i.width, i.rotation,
      json_build_object('id', a.id, 'title', a.title, 'isPublic', a.is_public,
        'rev', a.image_rev, 'imgWidth', a.img_width, 'imgHeight', a.img_height,
        'border', json_build_object('color', a.border_color, 'width', a.border_width)) as artwork
    from wall_items i join artworks a on a.id = i.artwork_id
    where i.wall_id = ${id} and (a.is_public or a.user_id = ${viewerId})
    order by i.z_index`;
  return {
    wall: { ...wall, items: rows.map(({ artworkId, x, y, width, rotation }) => ({ artworkId, x, y, width, rotation })) },
    artworks: rows.map((r) => r.artwork),
  };
}

export async function saveWall(userId: string, wall: Wall) {
  await db().begin(async (sql) => {
    // 유저 행을 잠가 동시에 저장해도 벽이 두 개 생기거나 배치가 섞이지 않게 한다
    await sql`select 1 from users where id = ${userId} for update`;
    const values = {
      width: wall.width, height: wall.height, background: wall.background,
      mode: wall.mode, grid_cols: wall.gridCols, grid_margin: wall.gridMargin,
    };
    let [row] = await sql<{ id: string }[]>`
      select id from walls where user_id = ${userId} order by created_at limit 1`;
    if (row) await sql`update walls set ${sql(values)}, updated_at = now() where id = ${row.id}`;
    else [row] = await sql<{ id: string }[]>`insert into walls ${sql({ ...values, user_id: userId })} returning id`;

    await sql`delete from wall_items where wall_id = ${row.id}`;
    if (!wall.items.length) return;
    // artworks와 조인해 남의 그림이나 이미 지운 그림은 걸러 낸다
    const items = wall.items.map((item, z) => ({ ...item, z }));
    await sql`
      insert into wall_items (wall_id, artwork_id, x, y, width, rotation, z_index)
      select ${row.id}, a.id, i.x, i.y, i.width, i.rotation, i.z
      from jsonb_to_recordset(${sql.json(items)})
        as i("artworkId" uuid, x real, y real, width real, rotation real, z int)
      join artworks a on a.id = i."artworkId" and a.user_id = ${userId}`;
  });
}
