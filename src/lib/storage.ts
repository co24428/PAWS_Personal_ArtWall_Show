import "server-only";
import { mkdir, readFile, rm, stat, writeFile } from "node:fs/promises";
import path from "node:path";

export const IMAGE_KINDS = ["original", "image", "thumb"] as const;
export type ImageKind = (typeof IMAGE_KINDS)[number];
export const isImageKind = (v: string): v is ImageKind => (IMAGE_KINDS as readonly string[]).includes(v);

/** rev는 다시 편집한 버전. 원본은 바뀌지 않으므로 버전이 없다. */
export const imagePath = (userId: string, artworkId: string, kind: ImageKind, rev: string | null = null) =>
  `${userId}/${artworkId}/${kind}${rev && kind !== "original" ? `-${rev}` : ""}.jpg`;

export const refPath = (userId: string, artworkId: string, refId: string) => `${userId}/${artworkId}/ref-${refId}.jpg`;

export const avatarPath = (userId: string, rev: string) => `${userId}/avatar-${rev}.jpg`;

interface Storage {
  put(key: string, data: Uint8Array<ArrayBuffer>): Promise<void>;
  get(key: string): Promise<BodyInit | null>;
  exists(key: string): Promise<boolean>;
  remove(keys: string[]): Promise<void>;
}

const BUCKET = "paws-artworks";

function supabaseStorage(url: string, secret: string): Storage {
  const base = `${url.replace(/\/$/, "")}/storage/v1/object`;
  const call = (target: string, init?: RequestInit) =>
    fetch(`${base}/${target}`, {
      ...init,
      cache: "no-store",
      headers: { apikey: secret, authorization: `Bearer ${secret}`, ...init?.headers },
    });
  const fail = async (action: string, res: Response) =>
    new Error(`Supabase Storage ${action} 실패 (${res.status}): ${(await res.text()).slice(0, 200)}`);
  // 없는 파일을 400으로 알려 주는 경우가 있어 본문의 statusCode까지 확인한다
  const isMissing = async (res: Response) =>
    res.status === 404 || (res.status === 400 && /"statusCode":\s*"?404/.test(await res.clone().text()));

  return {
    async put(key, data) {
      const res = await call(`${BUCKET}/${key}`, {
        method: "POST",
        body: data,
        headers: { "content-type": "image/jpeg", "x-upsert": "true" },
      });
      if (!res.ok) throw await fail("업로드", res);
    },
    async get(key) {
      const res = await call(`authenticated/${BUCKET}/${key}`);
      if (res.ok) return res.body;
      if (await isMissing(res)) return null;
      throw await fail("읽기", res);
    },
    async exists(key) {
      const res = await call(`info/${BUCKET}/${key}`);
      if (res.ok) return true;
      if (await isMissing(res)) return false;
      throw await fail("확인", res);
    },
    async remove(keys) {
      const res = await call(BUCKET, {
        method: "DELETE",
        body: JSON.stringify({ prefixes: keys }),
        headers: { "content-type": "application/json" },
      });
      if (!res.ok) throw await fail("삭제", res);
    },
  };
}

function localStorage(root: string): Storage {
  const file = (key: string) => path.join(/*turbopackIgnore: true*/ root, key);
  const missing = (e: unknown) => (e as NodeJS.ErrnoException).code === "ENOENT";
  return {
    async put(key, data) {
      await mkdir(path.dirname(file(key)), { recursive: true });
      await writeFile(file(key), data);
    },
    get: (key) =>
      readFile(file(key)).then((b) => new Uint8Array(b), (e) => { if (missing(e)) return null; throw e; }),
    exists: (key) => stat(file(key)).then(() => true, (e) => { if (missing(e)) return false; throw e; }),
    async remove(keys) {
      await Promise.all(keys.map((key) => rm(file(key), { force: true })));
    },
  };
}

let instance: Storage | undefined;

export function storage(): Storage {
  if (instance) return instance;
  const { SUPABASE_URL, SUPABASE_SECRET_KEY, LOCAL_STORAGE_DIR, NODE_ENV } = process.env;
  if (SUPABASE_URL && SUPABASE_SECRET_KEY) instance = supabaseStorage(SUPABASE_URL, SUPABASE_SECRET_KEY);
  else if (LOCAL_STORAGE_DIR || NODE_ENV !== "production") instance = localStorage(LOCAL_STORAGE_DIR || ".storage");
  else throw new Error("환경변수 SUPABASE_URL과 SUPABASE_SECRET_KEY가 필요합니다.");
  return instance;
}
