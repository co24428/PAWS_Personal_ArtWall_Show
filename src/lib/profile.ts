import "server-only";
import { db } from "./db";
import type { Person } from "./types";

export type Profile = Person & { bio: string; link: string };

export async function findProfile(publicId: string): Promise<Profile | null> {
  const [profile] = await db()<Profile[]>`
    select public_id as "publicId", nickname, bio, link, avatar_rev as "avatar"
    from users where public_id = ${publicId.toLowerCase()}`;
  return profile ?? null;
}
