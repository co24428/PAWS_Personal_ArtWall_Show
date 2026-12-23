import "server-only";
import { db } from "./db";

export type Profile = { publicId: string; nickname: string; bio: string; link: string };

export async function findProfile(publicId: string): Promise<Profile | null> {
  const [profile] = await db()<Profile[]>`
    select public_id as "publicId", nickname, bio, link
    from users where public_id = ${publicId.toLowerCase()}`;
  return profile ?? null;
}
