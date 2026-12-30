/** 이 종류로 이동하면 화면 전환과 그림 이동 애니메이션을 모두 끈다. 탐색으로 갈 때 쓴다. */
export const STILL = ["still"];

/** 화면 전체의 전환 */
export const PAGE = { still: "none", push: "push", pop: "pop", up: "up", down: "down", default: "swap" };

/** 같은 그림이 두 화면에 있을 때 이어지는 이동 */
export const MORPH = { still: "none", default: "morph" };
