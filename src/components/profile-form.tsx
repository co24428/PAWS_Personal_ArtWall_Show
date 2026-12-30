"use client";

import Link from "next/link";
import { useActionState } from "react";
import { updateProfile, type ProfileState } from "@/app/actions";
import { FormError } from "./form-error";

export function ProfileForm({ initial }: { initial: ProfileState }) {
  const [state, action, pending] = useActionState(updateProfile, initial);
  return (
    <form action={action} className="space-y-5">
      <div>
        <label htmlFor="nickname" className="label">닉네임</label>
        <input id="nickname" name="nickname" className="input" defaultValue={state.nickname} required maxLength={20} />
      </div>
      <div>
        <label htmlFor="bio" className="label">소개</label>
        <textarea id="bio" name="bio" className="input" rows={4} defaultValue={state.bio} aria-describedby="bio-help" />
        <p id="bio-help" className="mt-1 text-sm text-muted">150자까지</p>
      </div>
      <div>
        <label htmlFor="link" className="label">링크</label>
        <input id="link" name="link" className="input" defaultValue={state.link} inputMode="url" autoCapitalize="none" autoComplete="url" placeholder="instagram.com/내계정" />
      </div>
      <p className="text-sm text-muted">여기에 적은 내용은 다른 사용자에게 보입니다.</p>
      <FormError message={state.error} />
      <div className="flex gap-2">
        <Link href="/me" transitionTypes={["pop"]} className="btn-quiet">취소</Link>
        <button className="btn-primary flex-1" disabled={pending}>{pending ? "저장 중…" : "저장"}</button>
      </div>
    </form>
  );
}
