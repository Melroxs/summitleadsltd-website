import type { Metadata } from "next";
import { EventBookDashboard } from "@/components/event-book-dashboard";
import "./dashboard.css";

export const metadata: Metadata = {
  title: "Event Organiser Portal | The Event Book",
  description: "Create and manage your event memory collections.",
  robots: { index: false, follow: false, noarchive: true },
};

export default function EventBookDashboardPage() {
  return <EventBookDashboard />;
}
