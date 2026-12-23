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
    <form action={action}>
      <label htmlFor="code" className="label">입장 코드</label>
      <input
        id="code" name="code" className="input" defaultValue={state.code} maxLength={CODE_MAX}
        required autoComplete="off" autoCapitalize="none" autoCorrect="off" spellCheck={false}
        aria-describedby="code-help code-error"
      />
      <p id="code-help" className="mt-1.5 text-sm text-muted">
        나만 아는 코드를 6자 이상으로 정해 입력하세요. 다음에도 같은 코드로 들어옵니다.
      </p>
      <FormError id="code-error" message={state.error} />
      <button className="btn-primary mt-5 w-full" disabled={pending}>
        {pending ? "확인 중…" : "입장하기"}
      </button>
    </form>
  );
}

function SignupStep({ code, onBack }: { code: string; onBack: () => void }) {
  const [state, action, pending] = useActionState(signup, {});
  return (
    <form action={action} className="space-y-5">
      <div>
        <h2 className="text-lg font-semibold">처음 쓰는 코드예요. 새로 시작할까요?</h2>
        <p className="mt-1 text-sm text-muted">
          입력한 코드: <strong className="text-ink">{code}</strong>
          <br />잊으면 다시 들어올 수 없으니 꼭 기억해 두세요.
        </p>
      </div>
      <input type="hidden" name="code" value={code} />
      <div>
        <label htmlFor="publicId" className="label">공개 ID</label>
        <input
          id="publicId" name="publicId" className="input" defaultValue={state.publicId}
          required minLength={3} maxLength={20} autoComplete="off" autoCapitalize="none"
          autoCorrect="off" spellCheck={false} aria-describedby="id-help"
        />
        <p id="id-help" className="mt-1.5 text-sm text-muted">
          다른 사람이 나를 찾는 이름이에요. 영문 소문자, 숫자, 밑줄(_)만 쓸 수 있고 입장 코드와 다르게 정하세요.
        </p>
      </div>
      <div>
        <label htmlFor="nickname" className="label">닉네임</label>
        <input
          id="nickname" name="nickname" className="input" defaultValue={state.nickname}
          required maxLength={20} autoComplete="off"
        />
      </div>
      <FormError message={state.error} />
      <div className="flex gap-2">
        <button type="button" className="btn-quiet" onClick={onBack} disabled={pending}>코드 다시 입력</button>
        <button className="btn-primary flex-1" disabled={pending}>
          {pending ? "만드는 중…" : "새로 시작하기"}
        </button>
      </div>
    </form>
  );
}
