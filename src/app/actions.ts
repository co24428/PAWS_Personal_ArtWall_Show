"use server";

import { createHmac } from "node:crypto";
import { revalidatePath } from "next/cache";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import postgres from "postgres";
import { db } from "@/lib/db";
import { requireEnv } from "@/lib/env";
import { isImageSize, isUuid, parseBorder, parseInfo, parseLibrary, parseRefs, parseWall } from "@/lib/parse";
import { createSession, destroySession, requireUser } from "@/lib/session";
import { IMAGE_KINDS, imagePath, refPath, storage } from "@/lib/storage";
import { addGuestEntry, removeGuestEntry } from "@/lib/guestbook";
import { insertWall } from "@/lib/walls";
import { addToMatchingLibraries, matchingLibraries, saveLibrary as storeLibrary } from "@/lib/libraries";
import { parseDoodle } from "@/lib/doodle";
import type { ArtRef, ArtworkInfo, Border, Doodle, LibraryInput, Wall } from "@/lib/types";
import {
  bioError, codeError, field, nicknameError, parseLink, publicIdError,
} from "@/lib/validation";

const MAX_ATTEMPTS = 10;
const WINDOW_MINUTES = 10;
const TOO_MANY = `시도가 너무 많아요. ${WINDOW_MINUTES}분 뒤에 다시 해 주세요.`;

const keyedHash = (scope: string, value: string) =>
  createHmac("sha256", requireEnv("CODE_SECRET")).update(`${scope}:${value}`).digest("hex");

/** 시도를 먼저 기록한 뒤 세어, 동시에 보낸 요청도 제한을 넘지 못하게 한다. */
async function recordAttempt(): Promise<{ id: string } | null> {
  const sql = db();
  const ip = (await headers()).get("x-forwarded-for")?.split(",")[0].trim() ?? "unknown";
  const ipHash = keyedHash("ip", ip);
  await sql`delete from entry_attempts where created_at < now() - interval '1 day'`;
  const [attempt] = await sql<{ id: string }[]>`
    insert into entry_attempts (ip_hash) values (${ipHash}) returning id`;
  const [{ count }] = await sql<{ count: number }[]>`
    select count(*)::int as count from entry_attempts
    where ip_hash = ${ipHash} and created_at > now() - ${WINDOW_MINUTES} * interval '1 minute'`;
  if (count <= MAX_ATTEMPTS) return attempt;
  await forgetAttempt(attempt.id);
  return null;
}

const forgetAttempt = (id: string) => db()`delete from entry_attempts where id = ${id}`;

export type EnterState = { error?: string; code?: string; isNew?: boolean };

export async function enter(_: EnterState, form: FormData): Promise<EnterState> {
  const code = field(form, "code");
  const error = codeError(code);
  if (error) return { error, code };

  const attempt = await recordAttempt();
  if (!attempt) return { error: TOO_MANY, code };

  const [user] = await db()<{ id: string }[]>`
    select id from users where code_hash = ${keyedHash("code", code)}`;
  if (!user) return { code, isNew: true };

  await forgetAttempt(attempt.id);
  await createSession(user.id);
  redirect("/home");
}

export type SignupState = { error?: string; publicId?: string; nickname?: string };

export async function signup(_: SignupState, form: FormData): Promise<SignupState> {
  const code = field(form, "code");
  const publicId = field(form, "publicId").toLowerCase();
  const nickname = field(form, "nickname");
  const values = { publicId, nickname };
  const error = codeError(code) ?? publicIdError(publicId) ?? nicknameError(nickname);
  if (error) return { ...values, error };

  const attempt = await recordAttempt();
  if (!attempt) return { ...values, error: TOO_MANY };

  let userId: string;
  try {
    const [user] = await db()<{ id: string }[]>`
      insert into users (code_hash, public_id, nickname)
      values (${keyedHash("code", code)}, ${publicId}, ${nickname}) returning id`;
    userId = user.id;
  } catch (e) {
    if (e instanceof postgres.PostgresError && e.code === "23505") {
      return {
        ...values,
        error: e.constraint_name === "users_public_id_key"
          ? "이미 쓰고 있는 ID예요. 다른 ID를 입력해 주세요."
          : "이 코드로는 새로 시작할 수 없어요. 코드를 다시 입력해 주세요.",
      };
    }
    throw e;
  }
  await createSession(userId);
  redirect("/home");
}

export type ProfileState = { error?: string; nickname: string; bio: string; link: string };

export async function updateProfile(_: ProfileState, form: FormData): Promise<ProfileState> {
  const user = await requireUser();
  const nickname = field(form, "nickname");
  const bio = field(form, "bio").replace(/\r\n/g, "\n");
  const values = { nickname, bio, link: field(form, "link") };
  const parsed = parseLink(values.link);
  const error = nicknameError(nickname) ?? bioError(bio) ?? ("error" in parsed ? parsed.error : undefined);
  if (error || "error" in parsed) return { ...values, error };

  await db()`
    update users set nickname = ${nickname}, bio = ${bio}, link = ${parsed.link}
    where id = ${user.id}`;
  redirect("/me");
}

export async function logout() {
  await destroySession();
  redirect("/");
}

const infoColumns = (info: ArtworkInfo) => ({
  title: info.title, description: info.description, subjects: info.subjects, media: info.media,
  size_type: info.sizeType, width_mm: info.widthMm, height_mm: info.heightMm, is_public: info.isPublic, refs_private: info.refsPrivate, drawn_on: info.drawnOn, topic: info.topic,
  border_color: info.border.color, border_width: info.border.width,
});

export type NewArtwork = {
  id: string; info: ArtworkInfo; imgWidth: number; imgHeight: number; editParams: object; refs: ArtRef[]; steps: ArtRef[];
};

const isEditParams = (v: unknown) => typeof v === "object" && v !== null && JSON.stringify(v).length <= 2000;

type Photo = ArtRef & { kind: "ref" | "step" };

/** 레퍼런스와 과정 사진을 확인해 한 목록으로 합친다. 형식이 틀리면 null. */
function parsePhotos(refs: unknown, steps: unknown): Photo[] | null {
  const [a, b] = [parseRefs(refs), parseRefs(steps)];
  if (!a || !b || a.some((r) => b.some((s) => s.id === r.id))) return null;
  return [...a.map((r) => ({ ...r, kind: "ref" as const })), ...b.map((r) => ({ ...r, kind: "step" as const }))];
}

/** 사진을 refs 그대로 맞춘다. 빠진 것의 id를 돌려주므로, 저장이 끝난 뒤 파일을 지운다. */
async function syncRefs(sql: postgres.TransactionSql, artworkId: string, refs: Photo[]): Promise<string[]> {
  const removed = await sql<{ id: string }[]>`
    delete from artwork_refs where artwork_id = ${artworkId} and not (id = any(${refs.map((r) => r.id)}::uuid[])) returning id`;
  if (refs.length) {
    await sql`
      insert into artwork_refs ${sql(refs.map((r, position) => ({ artwork_id: artworkId, id: r.id, kind: r.kind, position, width: r.width, height: r.height })))}
      on conflict (artwork_id, id) do update set position = excluded.position`;
  }
  return removed.map((r) => r.id);
}

async function refsUploaded(userId: string, artworkId: string, refs: ArtRef[]) {
  const found = await Promise.all(refs.map((r) => storage().exists(refPath(userId, artworkId, r.id))));
  return !found.includes(false);
}

/** 이미지 3개를 먼저 /api/uploads로 올린 뒤 호출한다. */
export async function createArtwork(input: NewArtwork): Promise<{ error?: string }> {
  const user = await requireUser();
  const parsed = parseInfo(input?.info);
  if ("error" in parsed) return parsed;
  const { id, imgWidth, imgHeight, editParams } = input;
  if (!isUuid(id) || !isImageSize(imgWidth, imgHeight) || !isEditParams(editParams)) {
    return { error: "잘못된 요청이에요." };
  }
  const refs = parsePhotos(input.refs, input.steps);
  if (!refs) return { error: "레퍼런스와 과정 사진을 다시 골라 주세요." };
  const uploaded = await Promise.all(IMAGE_KINDS.map((kind) => storage().exists(imagePath(user.id, id, kind))));
  if (uploaded.includes(false) || !(await refsUploaded(user.id, id, refs))) return { error: "이미지가 다 올라가지 않았어요. 다시 저장해 주세요." };

  await db().begin(async (sql) => {
    // 응답을 못 받아 다시 저장해도 같은 그림이 두 번 생기지 않는다
    const inserted = await sql`
      insert into artworks ${sql({
        id, user_id: user.id, ...infoColumns(parsed.info), img_width: imgWidth, img_height: imgHeight,
        edit_params: sql.json(editParams as postgres.JSONValue),
      })} on conflict (id) do nothing`;
    if (!inserted.count) return;
    await syncRefs(sql, id, refs);
    await addToMatchingLibraries(sql, user.id, id);
  });
  revalidatePath("/", "layout");
  return {};
}

export async function updateArtwork(id: string, input: ArtworkInfo, inputRefs: ArtRef[], inputSteps: ArtRef[]): Promise<{ error?: string }> {
  const user = await requireUser();
  const parsed = parseInfo(input);
  if ("error" in parsed) return parsed;
  if (!isUuid(id)) return { error: "잘못된 요청이에요." };
  const refs = parsePhotos(inputRefs, inputSteps);
  if (!refs) return { error: "레퍼런스와 과정 사진을 다시 골라 주세요." };
  if (!(await refsUploaded(user.id, id, refs))) return { error: "사진이 다 올라가지 않았어요. 다시 저장해 주세요." };
  const removed = await db().begin(async (sql) => {
    const before = await matchingLibraries(sql, user.id, id);
    const updated = await sql`
      update artworks set ${sql(infoColumns(parsed.info))} where id = ${id} and user_id = ${user.id}`;
    if (!updated.count) return null;
    await addToMatchingLibraries(sql, user.id, id, before);
    return syncRefs(sql, id, refs);
  });
  if (!removed) return { error: "수정할 그림을 찾을 수 없어요." };
  if (removed.length) {
    await storage()
      .remove(removed.map((refId) => refPath(user.id, id, refId)))
      .catch((e) => console.error("레퍼런스 정리 실패", id, e));
  }
  revalidatePath("/", "layout");
  return {};
}

export type Reedit = { rev: string; imgWidth: number; imgHeight: number; editParams: object; border: Border };

/** 새 이미지 2개를 /api/uploads에 rev로 올린 뒤 호출한다. 원본은 그대로 둔다. */
export async function reeditArtwork(id: string, input: Reedit): Promise<{ error?: string }> {
  const user = await requireUser();
  const border = parseBorder(input?.border);
  if (!border || !isUuid(id) || !isUuid(input.rev) || !isImageSize(input.imgWidth, input.imgHeight) || !isEditParams(input.editParams)) {
    return { error: "잘못된 요청이에요." };
  }
  const { rev, imgWidth, imgHeight, editParams } = input;
  const kinds = ["image", "thumb"] as const;
  const uploaded = await Promise.all(kinds.map((kind) => storage().exists(imagePath(user.id, id, kind, rev))));
  if (uploaded.includes(false)) return { error: "이미지가 다 올라가지 않았어요. 다시 저장해 주세요." };

  const before = await db().begin(async (sql) => {
    const [old] = await sql<{ rev: string | null; ratio: number }[]>`
      select image_rev as "rev", img_height::float8 / img_width as ratio
      from artworks where id = ${id} and user_id = ${user.id} for update`;
    if (!old || old.rev === rev) return old;
    await sql`
      update artworks set image_rev = ${rev}, img_width = ${imgWidth}, img_height = ${imgHeight},
        border_color = ${border.color}, border_width = ${border.width}, edit_params = ${sql.json(editParams as postgres.JSONValue)}
      where id = ${id}`;
    // 벽에 걸린 그림은 긴 변의 길이를 지킨다. 격자에 맞춘 그림이 새 비율로도 칸에 꼭 맞는다.
    const scale = Math.max(1, old.ratio) / Math.max(1, imgHeight / imgWidth);
    await sql`update wall_items set width = width * ${scale}::float8 where artwork_id = ${id}`;
    return old;
  });
  if (!before) return { error: "수정할 그림을 찾을 수 없어요." };
  if (before.rev !== rev) {
    await storage()
      .remove(kinds.map((kind) => imagePath(user.id, id, kind, before.rev)))
      .catch((e) => console.error("이전 이미지 정리 실패", id, e));
  }
  revalidatePath("/", "layout");
  return {};
}

export async function deleteArtwork(id: string): Promise<{ error?: string }> {
  const user = await requireUser();
  if (!isUuid(id)) return { error: "잘못된 요청이에요." };
  // 함께 지워질 레퍼런스의 id까지 지우기 전 상태에서 읽는다
  const [deleted] = await db()<{ rev: string | null; refs: string[] }[]>`
    delete from artworks a where id = ${id} and user_id = ${user.id}
    returning image_rev as "rev", array(select f.id::text from artwork_refs f where f.artwork_id = a.id) as refs`;
  if (!deleted) return { error: "삭제할 그림을 찾을 수 없어요." };
  // 기록이 지워지면 이미지에는 더 이상 접근할 수 없으므로, 파일 정리에 실패해도 삭제는 성공이다
  await storage()
    .remove([...IMAGE_KINDS.map((kind) => imagePath(user.id, id, kind, deleted.rev)), ...deleted.refs.map((refId) => refPath(user.id, id, refId))])
    .catch((e) => console.error("이미지 파일 정리 실패", id, e));
  revalidatePath("/", "layout");
  return {};
}

export async function saveLibrary(id: string | null, input: LibraryInput): Promise<{ id: string } | { error: string }> {
  const user = await requireUser();
  const parsed = parseLibrary(input);
  if ("error" in parsed) return parsed;
  if (id !== null && !isUuid(id)) return { error: "잘못된 요청이에요." };
  const saved = await storeLibrary(user.id, id, parsed.library);
  if (!saved) return { error: "수정할 라이브러리를 찾을 수 없어요." };
  revalidatePath("/", "layout");
  return { id: saved };
}

export async function deleteLibrary(id: string): Promise<{ error?: string }> {
  const user = await requireUser();
  if (!isUuid(id)) return { error: "잘못된 요청이에요." };
  const deleted = await db().begin(async (sql) => {
    // 비공개 라이브러리에 속해 숨어 있던 전시가, 라이브러리가 사라지면서 공개되지 않게 한다
    await sql`
      update walls w set is_public = false from libraries l
      where l.id = w.library_id and l.id = ${id} and l.user_id = ${user.id} and not l.is_public`;
    return sql`delete from libraries where id = ${id} and user_id = ${user.id}`;
  });
  if (!deleted.count) return { error: "삭제할 라이브러리를 찾을 수 없어요." };
  revalidatePath("/", "layout");
  return {};
}

export async function createWall(libraryId: string | null, input: Wall): Promise<{ id: string } | { error: string }> {
  const user = await requireUser();
  const wall = parseWall(input);
  if (!wall || (libraryId !== null && !isUuid(libraryId))) return { error: "이름은 1~40자로 입력해 주세요." };
  const id = await insertWall(user.id, libraryId, wall);
  if (!id) return { error: "라이브러리를 찾을 수 없어요." };
  revalidatePath("/", "layout");
  return { id };
}

export async function deleteWall(id: string): Promise<{ error?: string }> {
  const user = await requireUser();
  if (!isUuid(id)) return { error: "잘못된 요청이에요." };
  const deleted = await db()`delete from walls where id = ${id} and user_id = ${user.id}`;
  if (!deleted.count) return { error: "삭제할 전시를 찾을 수 없어요." };
  revalidatePath("/", "layout");
  return {};
}

/** 전시에 한 줄이나 낙서를 남긴다. */
export async function signGuestbook(wallId: string, input: { body?: string; doodle?: Doodle }): Promise<{ error?: string }> {
  const user = await requireUser();
  const body = typeof input?.body === "string" ? input.body.normalize("NFC").replace(/\s+/g, " ").trim() : "";
  const doodle = body ? null : parseDoodle(input?.doodle);
  if (!isUuid(wallId) || (!body && !doodle)) return { error: "한 줄을 쓰거나 낙서를 그려 주세요." };
  if ([...body].length > 60) return { error: "60자까지 쓸 수 있어요." };
  const error = await addGuestEntry(user.id, wallId, body || null, doodle);
  if (error) return { error };
  revalidatePath(`/wall/${wallId}`);
  return {};
}

/** 쓴 사람과 전시 주인이 지울 수 있다. */
export async function eraseGuestbook(wallId: string, id: string): Promise<{ error?: string }> {
  const user = await requireUser();
  if (!isUuid(id) || !isUuid(wallId)) return { error: "잘못된 요청이에요." };
  if (!(await removeGuestEntry(user.id, id))) return { error: "이미 지워졌거나 지울 수 없는 글이에요." };
  revalidatePath(`/wall/${wallId}`);
  return {};
}
