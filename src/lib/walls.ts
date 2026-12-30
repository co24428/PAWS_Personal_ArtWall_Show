import "server-only";
import { db } from "./db";
import { isUuid } from "./parse";
import { toLight, toMaterial } from "./wall-look";
import type { ArtworkThumb, Exhibition, ExhibitionPage, Wall, WallItem } from "./types";

type Row = Omit<ExhibitionPage, "wall" | "artworks"> & Omit<Wall, "items" | "title" | "isPublic"> & {
  ownPublic: boolean; hung: { item: WallItem; artwork: ArtworkThumb }[];
};

/** 전시 w와 걸린 그림을 읽는다. 비공개 그림은 주인에게만 보인다. l은 전시가 속한 라이브러리. */
const columns = (viewerId: string) => db()`
  w.id, w.title, w.is_public as "ownPublic", w.is_public and coalesce(l.is_public, true) as "isPublic",
  case when l.id is not null then json_build_object('id', l.id, 'title', l.title) end as library,
  w.width, w.height, w.background, w.material, w.light, w.mode, w.grid_cols as "gridCols", w.grid_margin as "gridMargin",
  w.user_id = ${viewerId} as "isMine",
  json_build_object('publicId', u.public_id, 'nickname', u.nickname, 'avatar', u.avatar_rev) as owner,
  coalesce((
    select json_agg(json_build_object(
      'item', json_build_object('artworkId', i.artwork_id, 'x', i.x, 'y', i.y, 'width', i.width, 'rotation', i.rotation, 'frame', i.frame),
      'artwork', json_build_object('id', a.id, 'title', a.title, 'isPublic', a.is_public, 'rev', a.image_rev,
        'imgWidth', a.img_width, 'imgHeight', a.img_height,
        'border', json_build_object('color', a.border_color, 'width', a.border_width))
    ) order by i.z_index)
    from wall_items i join artworks a on a.id = i.artwork_id
    where i.wall_id = w.id and (a.is_public or a.user_id = ${viewerId})
  ), '[]') as hung`;

const from = () => db()`walls w join users u on u.id = w.user_id left join libraries l on l.id = w.library_id`;

/** 비공개 라이브러리에 속한 전시도 함께 숨긴다. */
export const canSee = (viewerId: string) => db()`(w.user_id = ${viewerId} or (w.is_public and coalesce(l.is_public, true)))`;

function toPage({ width, height, background, material, light, mode, gridCols, gridMargin, ownPublic, hung, ...rest }: Row): ExhibitionPage {
  return {
    ...rest,
    wall: { title: rest.title, isPublic: ownPublic, width, height, background, material: toMaterial(material), light: toLight(light), mode, gridCols, gridMargin, items: hung.map((h) => h.item) },
    artworks: hung.map((h) => h.artwork),
  };
}

/** 최근에 만든 것부터. 다른 사람에게는 볼 수 있는 그림이 걸린 공개 전시만 보인다. */
export async function listExhibitions(viewerId: string, ownerPublicId: string, libraryId?: string): Promise<Exhibition[]> {
  const rows = await db()<Row[]>`
    select ${columns(viewerId)} from ${from()}
    where u.public_id = ${ownerPublicId} and ${canSee(viewerId)} ${libraryId ? db()`and w.library_id = ${libraryId}` : db()``}
    order by w.created_at desc, w.id`;
  return rows.map(toPage).filter((e) => e.isMine || e.artworks.length > 0);
}

export async function findExhibition(viewerId: string, id: string): Promise<ExhibitionPage | null> {
  if (!isUuid(id)) return null;
  const [row] = await db()<Row[]>`select ${columns(viewerId)} from ${from()} where w.id = ${id} and ${canSee(viewerId)}`;
  return row ? toPage(row) : null;
}

const settings = (wall: Wall) => ({
  title: wall.title, is_public: wall.isPublic, width: wall.width, height: wall.height, background: wall.background, material: wall.material, light: wall.light,
  mode: wall.mode, grid_cols: wall.gridCols, grid_margin: wall.gridMargin,
});

/** 빈 전시를 만든다. 내 라이브러리가 아니면 null. */
export async function insertWall(userId: string, libraryId: string | null, wall: Wall): Promise<string | null> {
  const sql = db();
  if (libraryId) {
    const [library] = await sql`select 1 from libraries where id = ${libraryId} and user_id = ${userId}`;
    if (!library) return null;
  }
  const [row] = await sql<{ id: string }[]>`
    insert into walls ${sql({ ...settings(wall), user_id: userId, library_id: libraryId })} returning id`;
  return row.id;
}

/** 설정과 배치를 통째로 저장한다. 내 전시가 아니면 false. */
export async function saveWall(userId: string, id: string, wall: Wall): Promise<boolean> {
  return db().begin(async (sql) => {
    // 갱신이 행을 잠그므로 동시에 저장해도 배치가 섞이지 않는다
    const updated = await sql`
      update walls set ${sql(settings(wall))}, updated_at = now() where id = ${id} and user_id = ${userId}`;
    if (!updated.count) return false;
    await sql`delete from wall_items where wall_id = ${id}`;
    if (!wall.items.length) return true;
    // artworks와 조인해 남의 그림이나 이미 지운 그림은 걸러 낸다
    const items = wall.items.map((item, z) => ({ ...item, z }));
    await sql`
      insert into wall_items (wall_id, artwork_id, x, y, width, rotation, frame, z_index)
      select ${id}, a.id, i.x, i.y, i.width, i.rotation, i.frame, i.z
      from jsonb_to_recordset(${sql.json(items)})
        as i("artworkId" uuid, x real, y real, width real, rotation real, frame text, z int)
      join artworks a on a.id = i."artworkId" and a.user_id = ${userId}`;
    return true;
  });
}
