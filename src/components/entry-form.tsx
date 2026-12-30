"use client";

import { useActionState, useEffect, useState } from "react";
import { enter, signup, type EnterState } from "@/app/actions";
import { clearGrids } from "@/lib/client/grid-cache";
import { CODE_MAX } from "@/lib/validation";
import { FormError } from "./form-error";

export function EntryForm() {
  const [attempt, setAttempt] = useState(0);
  const [code, setCode] = useState("");
  useEffect(clearGrids, []);
  // key가 바뀌면 이전 단계의 상태가 초기화된다
  return (
    <CodeStep
      key={attempt}
      initialCode={code}
      onRetry={(previous) => {
        setCode(previous);
        setAttempt((n) => n + 1);
      }}
    />
  );
}

function CodeStep({ initialCode, onRetry }: { initialCode: string; onRetry: (code: string) => void }) {
  const [state, action, pending] = useActionState<EnterState, FormData>(enter, { code: initialCode });

  if (state.isNew && state.code) {
    return <SignupStep code={state.code} onBack={() => onRetry(state.code ?? "")} />;
  }
  return (
    <form action={action} className="flex flex-1 flex-col">
      <p className="mt-1.5 mb-6.5 text-center text-[#5c5c61]">내 그림을 모으고, 나만의 아트월에 전시하세요.</p>
      <label htmlFor="code" className="label">입장 코드</label>
      <input
        id="code" name="code" className="input h-13.5 text-lg" defaultValue={state.code} maxLength={CODE_MAX}
        required autoComplete="off" autoCapitalize="none" autoCorrect="off" spellCheck={false}
        aria-describedby="code-help code-error"
      />
      <p id="code-help" className="mt-2.5 px-1 text-sm text-muted">
        나만 아는 코드를 6자 이상으로 정해 입력하세요. 다음에도 같은 코드로 들어옵니다.
      </p>
      <FormError id="code-error" message={state.error} />
      <div className="mt-auto pt-8">
        <button className="btn-primary h-13.5 w-full text-lg" disabled={pending}>{pending ? "확인 중…" : "입장하기"}</button>
      </div>
    </form>
  );
}

function SignupStep({ code, onBack }: { code: string; onBack: () => void }) {
  const [state, action, pending] = useActionState(signup, {});
  const field = "h-14 min-w-0 flex-1 bg-transparent text-right text-base outline-none";
  return (
    <form action={action} className="flex flex-1 flex-col">
      <p className="mt-1.5 mb-5 text-center text-base text-[#5c5c61]">
        처음 쓰는 코드예요: <strong className="font-semibold text-ink">{code}</strong>
        <br />잊으면 다시 들어올 수 없으니 꼭 기억해 두세요.
      </p>
      <input type="hidden" name="code" value={code} />
      <div className="card px-4.5 shadow-[0_0_0_0.5px_rgb(0_0_0/0.06)] focus-within:shadow-[0_0_0_3px_#6fa593]">
        <div className="flex items-center gap-3 border-b border-line">
          <label htmlFor="publicId">공개 ID</label>
          <input
            id="publicId" name="publicId" className={field} defaultValue={state.publicId}
            required minLength={3} maxLength={20} autoComplete="off" autoCapitalize="none"
            autoCorrect="off" spellCheck={false} aria-describedby="id-help"
          />
        </div>
        <div className="flex items-center gap-3">
          <label htmlFor="nickname">닉네임</label>
          <input id="nickname" name="nickname" className={field} defaultValue={state.nickname} required maxLength={20} autoComplete="off" />
        </div>
      </div>
      <p id="id-help" className="mt-2.5 px-1 text-sm text-muted">
        공개 ID는 다른 사람이 나를 찾는 이름이에요. 영문 소문자, 숫자, 밑줄(_)만 쓸 수 있고 입장 코드와 다르게 정하세요.
      </p>
      <FormError message={state.error} />
      <div className="mt-auto flex flex-col gap-1.5 pt-8">
        <button className="btn-primary h-13.5 text-lg" disabled={pending}>{pending ? "만드는 중…" : "새로 시작하기"}</button>
        <button type="button" className="btn-text" onClick={onBack} disabled={pending}>코드 다시 입력</button>
      </div>
    </form>
  );
}
