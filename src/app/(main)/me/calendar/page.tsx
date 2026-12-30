import type { Metadata } from "next";
import { CalendarPage } from "@/components/calendar/calendar-page";
import { requireUser } from "@/lib/session";

export const metadata: Metadata = { title: "그림 달력" };

export default async function MyCalendarPage({ searchParams }: PageProps<"/me/calendar">) {
  const user = await requireUser();
  return <CalendarPage viewerId={user.id} person={user} month={(await searchParams).m} title="그림 달력" />;
}
