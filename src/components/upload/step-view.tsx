import { ViewTransition, type ReactNode } from "react";

const kinds = { push: "push", pop: "pop", default: "none" };

/** 같은 화면 안에서 단계가 넘어갈 때 옆으로 밀리는 전환. 단계마다 key를 다르게 준다. */
export function StepView({ children }: { children: ReactNode }) {
  return (
    <ViewTransition enter={kinds} exit={kinds} default="none">
      <div>{children}</div>
    </ViewTransition>
  );
}
