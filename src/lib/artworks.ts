import "server-only";
import { cleanCategories, type Categories } from "./catalog";
import { db } from "./db";
import { isUuid } from "./parse";
import { reactionsJson } from "./reactions";
import type { Artwork, ArtRef, ArtworkPage, ArtworkThumb, DayArtwork, MyArtwork, Person, Reactions, StreamBatch, StreamItem } from "./types";

const PAGE_SIZE = 24;

const photosJson = (kind: "ref" | "step") => db()`
  coalesce((select json_agg(json_build_object('id', f.id, 'width', f.width, 'height', f.height) order by f.position)
    from artwork_refs f where f.artwork_id = a.id and f.kind = ${kind}), '[]')`;

/** 나만 보기로 둔 레퍼런스는 주인이 아니면 없는 것처럼 보인다. */
const refsJson = (viewerId: string) => db()`
  case when a.refs_private and a.user_id <> ${viewerId} then '[]' else ${photosJson("ref")} end`;

/** 주소의 ?subject=a&subject=b 형태를 읽는다. 모르는 값은 무시한다. */
export function parseFilter(params: URLSearchParams): Categories {
  return cleanCategories({ subjects: params.getAll("subject"), media: params.getAll("medium"), sizes: params.getAll("size") });
}

// 같은 분류 안에서는 "또는", 다른 분류끼리는 "그리고"
function filterSql({ subjects, media, sizes }: Categories) {
  const sql = db();
  return sql`
    ${subjects.length ? sql`and a.subjects && ${subjects}` : sql``}
    ${media.length ? sql`and a.media && ${media}` : sql``}
    ${sizes.length ? sql`and a.size_type = any(${sizes})` : sql``}`;
}

const thumbColumns = () => db()`
  a.id, a.title, a.is_public as "isPublic", a.image_rev as "rev", a.img_width as "imgWidth", a.img_height as "imgHeight",
  json_build_object('color', a.border_color, 'width', a.border_width) as border`;

export async function listArtworks(
  viewerId: string,
  { ownerPublicId, reactedBy, filter, cursor }: {
    ownerPublicId?: string; reactedBy?: { publicId: string; kind: "save" | "repost" }; filter?: Categories; cursor?: string | null;
  },
): Promise<ArtworkPage> {
  const sql = db();
  // 반응한 그림은 그림을 올린 때가 아니라 반응한 때가 최신순의 기준이다
  const at = reactedBy ? sql`r.created_at` : sql`a.created_at`;
  // 커서는 "생성시각(마이크로초)_id". JS Date로 바꾸면 정밀도가 줄어 항목이 빠질 수 있어 문자열로 다룬다.
  const [micros, lastId] = cursor?.split("_") ?? [];
  const hasCursor = /^\d{1,17}$/.test(micros ?? "") && isUuid(lastId);
  const rows = await sql<(ArtworkThumb & { micros: string })[]>`
    select ${thumbColumns()}, (extract(epoch from ${at}) * 1000000)::bigint::text as micros
    from artworks a join users u on u.id = a.user_id
    ${reactedBy
      ? sql`join reactions r on r.artwork_id = a.id and r.kind = ${reactedBy.kind}
          and r.user_id = (select id from users where public_id = ${reactedBy.publicId})`
      : sql``}
    where ${ownerPublicId
      ? sql`u.public_id = ${ownerPublicId} and (a.is_public or a.user_id = ${viewerId})`
      : sql`a.is_public`}
      ${filter ? filterSql(filter) : sql``}
      ${hasCursor
        ? sql`and (${at}, a.id) < (timestamptz 'epoch' + ${micros}::bigint * interval '1 microsecond', ${lastId}::uuid)`
        : sql``}
    order by ${at} desc, a.id desc
    limit ${PAGE_SIZE + 1}`;
  const page = rows.slice(0, PAGE_SIZE);
  const last = page.at(-1);
  return {
    items: page.map(({ id, title, isPublic, rev, imgWidth, imgHeight, border }) => ({ id, title, isPublic, rev, imgWidth, imgHeight, border })),
    nextCursor: rows.length > PAGE_SIZE && last ? `${last.micros}_${last.id}` : null,
  };
}

/** 내 그림 전체. 아트월 편집기의 서랍과 라이브러리 고르기에 쓴다. */
export async function listAllMine(userId: string): Promise<MyArtwork[]> {
  return db()<MyArtwork[]>`
    select ${thumbColumns()}, a.subjects, a.media, a.size_type as "sizeType" from artworks a where a.user_id = ${userId}
    order by a.created_at desc, a.id desc`;
}

/** 한 해 동안 그린 그림. 그린 날 순서로 돌려준다. */
export async function listYear(viewerId: string, publicId: string, year: string): Promise<DayArtwork[]> {
  return db()<DayArtwork[]>`
    select ${thumbColumns()}, a.drawn_on::text as "drawnOn" from artworks a join users u on u.id = a.user_id
    where u.public_id = ${publicId} and (a.is_public or a.user_id = ${viewerId})
      and a.drawn_on >= ${`${year}-01-01`}::date and a.drawn_on <= ${`${year}-12-31`}::date
    order by a.drawn_on, a.created_at`;
}

export async function countArtworks(viewerId: string, publicId: string): Promise<number> {
  const [{ count }] = await db()<{ count: number }[]>`
    select count(*)::int as count from artworks a join users u on u.id = a.user_id
    where u.public_id = ${publicId} and (a.is_public or a.user_id = ${viewerId})`;
  return count;
}

type ArtworkDetail = Artwork & { isMine: boolean; reactions: Reactions; refs: ArtRef[]; steps: ArtRef[] };

export async function findArtwork(viewerId: string, id: string): Promise<ArtworkDetail | null> {
  if (!isUuid(id)) return null;
  const [artwork] = await db()<ArtworkDetail[]>`
    select ${thumbColumns()}, a.description, a.subjects, a.media, a.size_type as "sizeType", a.width_mm as "widthMm", a.height_mm as "heightMm",
      a.drawn_on::text as "drawnOn", a.created_at::text as "createdAt",
      json_build_object('publicId', u.public_id, 'nickname', u.nickname, 'avatar', u.avatar_rev) as owner,
      a.user_id = ${viewerId} as "isMine", ${reactionsJson(viewerId)} as reactions, ${refsJson(viewerId)} as refs, ${photosJson("step")} as steps, a.topic, a.refs_private and a.user_id = ${viewerId} as "refsPrivate"
    from artworks a join users u on u.id = a.user_id
    where a.id = ${id} and (a.is_public or a.user_id = ${viewerId})`;
  return artwork ?? null;
}

/** 조건에 맞는 공개 그림을 최근에 올린 유저. 유저당 한 번만 나온다. */
export async function recentUploaders(filter: Categories): Promise<Person[]> {
  return db()<Person[]>`
    select u.public_id as "publicId", u.nickname, u.avatar_rev as "avatar"
    from artworks a join users u on u.id = a.user_id
    where a.is_public ${filterSql(filter)}
    group by u.id order by max(a.created_at) desc limit 10`;
}

export async function searchUsers(query: string): Promise<Person[]> {
  const q = query.normalize("NFC").trim().replace(/^@/, "").toLowerCase();
  if (!q) return [];
  return db()<Person[]>`
    select public_id as "publicId", nickname, avatar_rev as "avatar" from users
    where starts_with(public_id, ${q}) or strpos(lower(nickname), ${q}) > 0
    order by public_id = ${q} desc, public_id limit 20`;
}

/** 다시 편집할 때 쓸 저장된 편집값. 내 그림만 읽을 수 있다. */
export async function findEditParams(userId: string, id: string): Promise<unknown> {
  const [row] = await db()<{ params: unknown }[]>`
    select edit_params as params from artworks where id = ${id} and user_id = ${userId}`;
  return row?.params;
}

const STREAM_SIZE = 40;

/** 공개 그림을 무작위로 섞어 돌려준다. */
export async function listRandom(viewerId: string, filter: Categories, topic: number | null): Promise<StreamBatch> {
  const items = await db()<StreamItem[]>`
    select ${thumbColumns()}, to_json(a.created_at) as "createdAt", greatest(a.width_mm, a.height_mm) as "longMm",
      a.subjects, a.media, a.size_type as "sizeType", a.width_mm as "widthMm", a.height_mm as "heightMm",
      json_build_object('publicId', u.public_id, 'nickname', u.nickname, 'avatar', u.avatar_rev) as owner,
      a.user_id = ${viewerId} as "isMine", ${reactionsJson(viewerId)} as reactions, ${refsJson(viewerId)} as refs, ${photosJson("step")} as steps, a.topic, a.refs_private and a.user_id = ${viewerId} as "refsPrivate"
    from artworks a join users u on u.id = a.user_id
    where a.is_public ${filterSql(filter)} ${topic === null ? db()`` : db()`and a.topic = ${topic}`}
    order by random() limit ${STREAM_SIZE}`;
  return { items: [...items], complete: items.length < STREAM_SIZE };
}
