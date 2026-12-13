import type { Metadata } from "next";
import { EventBookDashboard } from "@/components/event-book-dashboard";
import "./dashboard.css";
import "./moderator-download.css";

export const metadata: Metadata = {
  title: "Event Moderator Portal | The Event Book",
  description: "Review guest memories for your event.",
  robots: { index: false, follow: false, noarchive: true },
};

export default function EventBookDashboardPage() {
  return <EventBookDashboard />;
}
