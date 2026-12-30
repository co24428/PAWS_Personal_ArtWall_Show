import { listYear } from "@/lib/artworks";
import { isMonth, today } from "@/lib/dates";
import { BackButton } from "../back-button";
import { PageTransition } from "../page-transition";
import { TopBar } from "../top-bar";
import { ArtCalendar } from "./art-calendar";

/** 내 달력과 다른 사람의 달력이 함께 쓰는 화면. month는 주소의 ?m=2026-12 */
export async function CalendarPage({ viewerId, person, month, title }: { viewerId: string; person: { publicId: string }; month: unknown; title: string }) {
  const now = today();
  const shown = isMonth(month) && month <= now.slice(0, 7) ? month : now.slice(0, 7);
  const artworks = await listYear(viewerId, person.publicId, shown.slice(0, 4));
  return (
    <PageTransition>
      <div className="mx-auto -mt-[calc(1rem+env(safe-area-inset-top))] max-w-2xl md:-mt-6">
        <TopBar left={<BackButton />} title={title} />
        <ArtCalendar key={shown} initial={shown} today={now} artworks={artworks} />
      </div>
    </PageTransition>
  );
}
