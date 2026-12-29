import "server-only";
import type { TransactionSql } from "postgres";
import { db } from "./db";
import { isUuid } from "./parse";
import type { Library, LibraryCard, LibraryInput } from "./types";

const categories = () => db()`
  json_build_object('subjects', l.subjects, 'media', l.media, 'sizes', l.sizes) as categories`;

const thumb = () => db()`json_build_object('id', a.id, 'title', a.title, 'isPublic', a.is_public,
  'rev', a.image_rev, 'imgWidth', a.img_width, 'imgHeight', a.img_height,
  'border', json_build_object('color', a.border_color, 'width', a.border_width))`;

/** 그림 a가 라이브러리 l의 카테고리에 맞는지(catalog.ts의 matchesCategories와 같은 규칙). 자유 라이브러리는 항상 참. */
const matches = () => db()`
  (l.subjects = '{}' or a.subjects && l.subjects) and (l.media = '{}' or a.media && l.media)
  and (l.sizes = '{}' or a.size_type = any(l.sizes))`;

/** 라이브러리 l에 담겨 있고 지금 보는 사람에게 보이는 그림. 분류를 고쳐 더는 맞지 않는 그림은 빠진다. */
const visibleItems = (viewerId: string) => db()`
  library_items i join artworks a on a.id = i.artwork_id
  where i.library_id = l.id and (a.is_public or a.user_id = ${viewerId})
    and ${matches()}`;

/** 다른 사람에게는 공개이면서 볼 수 있는 그림이 있는 라이브러리만 보인다. */
export async function listLibraries(viewerId: string, ownerPublicId: string): Promise<LibraryCard[]> {
  return db()<LibraryCard[]>`
    select l.id, l.title, l.is_public as "isPublic", ${categories()},
      (select count(*)::int from ${visibleItems(viewerId)}) as count,
      coalesce((select json_agg(c.thumb) from (
        select ${thumb()} as thumb from ${visibleItems(viewerId)} order by a.created_at desc, a.id desc limit 4
      ) c), '[]') as covers
    from libraries l join users u on u.id = l.user_id
    where u.public_id = ${ownerPublicId}
      and (l.user_id = ${viewerId} or (l.is_public and exists (select 1 from ${visibleItems(viewerId)})))
    order by l.created_at desc, l.id`;
}

export async function findLibrary(viewerId: string, id: string): Promise<Library | null> {
  if (!isUuid(id)) return null;
  const [row] = await db()<Library[]>`
    select l.id, l.title, l.is_public as "isPublic", ${categories()},
      json_build_object('publicId', u.public_id, 'nickname', u.nickname, 'avatar', u.avatar_rev) as owner, l.user_id = ${viewerId} as "isMine",
      coalesce((select json_agg(${thumb()} order by a.created_at desc, a.id desc) from ${visibleItems(viewerId)}), '[]') as artworks
    from libraries l join users u on u.id = l.user_id
    where l.id = ${id} and (l.is_public or l.user_id = ${viewerId})`;
  return row ?? null;
}

/** 새로 만들거나 고친다. 종류(카테고리·자유)는 만들 때만 정한다. 고칠 라이브러리가 없으면 null. */
export async function saveLibrary(userId: string, id: string | null, input: LibraryInput): Promise<string | null> {
  return db().begin(async (sql) => {
    const { title, isPublic, categories, artworkIds } = input;
    const [row] = id
      ? await sql<{ id: string }[]>`
          update libraries set title = ${title}, is_public = ${isPublic}
          where id = ${id} and user_id = ${userId} returning id`
      : await sql<{ id: string }[]>`
          insert into libraries (user_id, title, is_public, subjects, media, sizes)
          values (${userId}, ${title}, ${isPublic}, ${categories.subjects}, ${categories.media}, ${categories.sizes}) returning id`;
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
    where a.id = ${artworkId} and l.user_id = ${userId} and (l.subjects || l.media || l.sizes) <> '{}' and ${matches()}`;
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
