import Link from "next/link";
import { BackIcon } from "./icons";

export function BackLink({ href, label = "뒤로" }: { href: string; label?: string }) {
  return <Link href={href} transitionTypes={["pop"]} aria-label={label} className="btn-round"><BackIcon /></Link>;
}
