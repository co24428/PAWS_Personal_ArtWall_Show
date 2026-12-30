import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { CalendarPage } from "@/components/calendar/calendar-page";
import { findProfile } from "@/lib/profile";
import { requireUser } from "@/lib/session";

export const metadata: Metadata = { title: "그림 달력" };

export default async function UserCalendarPage({ params, searchParams }: PageProps<"/u/[publicId]/calendar">) {
  const viewer = await requireUser();
  const profile = await findProfile((await params).publicId);
  if (!profile) notFound();
  return <CalendarPage viewerId={viewer.id} person={profile} month={(await searchParams).m} title={`${profile.nickname}의 달력`} />;
}
