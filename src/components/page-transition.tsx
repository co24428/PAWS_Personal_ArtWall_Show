import { ViewTransition, type ReactNode } from "react";
import { PAGE } from "@/lib/transitions";

/** 링크의 transitionTypes에 따라 화면이 밀려 들어오거나(push) 되돌아가거나(pop) 부드럽게 바뀐다. */
export function PageTransition({ children }: { children: ReactNode }) {
  return (
    <ViewTransition enter={PAGE} exit={PAGE} default="none">
      <div>{children}</div>
    </ViewTransition>
  );
}
