/** 이미지를 하나씩 올린다. done에 있는 것은 건너뛰어, 실패한 저장을 이어서 할 수 있다. */
export async function sendImages(id: string, files: Record<string, Blob>, done: Set<string>, rev?: string) {
  await Promise.all(
    Object.entries(files).map(async ([kind, body]) => {
      if (done.has(kind)) return;
      const res = await fetch(`/api/uploads/${id}/${kind}${rev ? `?rev=${rev}` : ""}`, { method: "PUT", body });
      if (!res.ok) throw new Error((await res.json().catch(() => null))?.error ?? "이미지를 올리지 못했어요. 다시 저장해 주세요.");
      done.add(kind);
    }),
  );
}

export const saveErrorMessage = (e: unknown) =>
  e instanceof TypeError ? "인터넷 연결을 확인하고 다시 저장해 주세요." : e instanceof Error ? e.message : "저장하지 못했어요.";
