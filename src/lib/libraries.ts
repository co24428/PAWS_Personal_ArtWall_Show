import "server-only";
import type { TransactionSql } from "postgres";
import { parseCategory } from "./catalog";
import { db } from "./db";
import { isUuid } from "./parse";
import type { Library, LibraryCard, LibraryInput } from "./types";

type Row = { group: string | null; value: string | null };
const withCategory = <T extends Row>({ group, value, ...rest }: T) => ({ ...rest, category: parseCategory(group, value) });

const thumb = () => db()`json_build_object('id', a.id, 'title', a.title, 'isPublic', a.is_public,
  'imgWidth', a.img_width, 'imgHeight', a.img_height,
  'border', json_build_object('color', a.border_color, 'width', a.border_width))`;

/** 그림 a가 라이브러리 l의 카테고리에 맞는지. 자유 라이브러리는 항상 참. */
const matches = () => db()`
  case l.category_group
    when 'subject' then a.subject = l.category_value
    when 'medium' then l.category_value = any(a.media)
    when 'size' then a.size_type is not distinct from l.category_value
    else true end`;

/** 라이브러리 l에 담겨 있고 지금 보는 사람에게 보이는 그림. 분류를 고쳐 더는 맞지 않는 그림은 빠진다. */
const visibleItems = (viewerId: string) => db()`
  library_items i join artworks a on a.id = i.artwork_id
  where i.library_id = l.id and (a.is_public or a.user_id = ${viewerId})
    and ${matches()}`;

/** 다른 사람에게는 공개이면서 볼 수 있는 그림이 있는 라이브러리만 보인다. */
export async function listLibraries(viewerId: string, ownerPublicId: string): Promise<LibraryCard[]> {
  const rows = await db()<(Omit<LibraryCard, "category"> & Row)[]>`
    select l.id, l.title, l.is_public as "isPublic", l.category_group as "group", l.category_value as "value",
      (select count(*)::int from ${visibleItems(viewerId)}) as count,
      coalesce((select json_agg(c.thumb) from (
        select ${thumb()} as thumb from ${visibleItems(viewerId)} order by a.created_at desc, a.id desc limit 4
      ) c), '[]') as covers
    from libraries l join users u on u.id = l.user_id
    where u.public_id = ${ownerPublicId}
      and (l.user_id = ${viewerId} or (l.is_public and exists (select 1 from ${visibleItems(viewerId)})))
    order by l.created_at desc, l.id`;
  return rows.map(withCategory);
}

export async function findLibrary(viewerId: string, id: string): Promise<Library | null> {
  if (!isUuid(id)) return null;
  const [row] = await db()<(Omit<Library, "category"> & Row)[]>`
    select l.id, l.title, l.is_public as "isPublic", l.category_group as "group", l.category_value as "value",
      json_build_object('publicId', u.public_id, 'nickname', u.nickname) as owner, l.user_id = ${viewerId} as "isMine",
      coalesce((select json_agg(${thumb()} order by a.created_at desc, a.id desc) from ${visibleItems(viewerId)}), '[]') as artworks
    from libraries l join users u on u.id = l.user_id
    where l.id = ${id} and (l.is_public or l.user_id = ${viewerId})`;
  return row ? withCategory(row) : null;
}

/** 새로 만들거나 고친다. 종류(카테고리·자유)는 만들 때만 정한다. 고칠 라이브러리가 없으면 null. */
export async function saveLibrary(userId: string, id: string | null, input: LibraryInput): Promise<string | null> {
  return db().begin(async (sql) => {
    const { title, isPublic, category, artworkIds } = input;
    const [row] = id
      ? await sql<{ id: string }[]>`
          update libraries set title = ${title}, is_public = ${isPublic}
          where id = ${id} and user_id = ${userId} returning id`
      : await sql<{ id: string }[]>`
          insert into libraries (user_id, title, is_public, category_group, category_value)
          values (${userId}, ${title}, ${isPublic}, ${category?.group ?? null}, ${category?.value ?? null}) returning id`;
    if (!row) return null;
    await sql`delete from library_items where library_id = ${row.id}`;
    // 내 그림만 담긴다
    await sql`
      insert into library_items (library_id, artwork_id)
      select ${row.id}, a.id from artworks a where a.user_id = ${userId} and a.id = any(${artworkIds}::uuid[])`;
    return row.id;
  });
}

/** 그림의 분류에 맞는 내 카테고리별 라이브러리 */
export async function matchingLibraries(sql: TransactionSql, userId: string, artworkId: string): Promise<string[]> {
  const rows = await sql<{ id: string }[]>`
    select l.id from libraries l join artworks a on a.user_id = l.user_id
    where a.id = ${artworkId} and l.user_id = ${userId} and l.category_group is not null and ${matches()}`;
  return rows.map((row) => row.id);
}

/**
 * 새로 맞게 된 카테고리별 라이브러리에 그림을 담는다.
 * 전부터 맞던 곳(already)은 건드리지 않아, 직접 뺀 그림이 되돌아오지 않는다.
 */
export async function addToMatchingLibraries(sql: TransactionSql, userId: string, artworkId: string, already: string[] = []) {
  const ids = (await matchingLibraries(sql, userId, artworkId)).filter((id) => !already.includes(id));
  if (!ids.length) return;
  await sql`
    insert into library_items (library_id, artwork_id)
    select id, ${artworkId} from unnest(${ids}::uuid[]) as id on conflict do nothing`;
}
