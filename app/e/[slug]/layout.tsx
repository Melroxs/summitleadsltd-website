import type { Metadata } from "next";
import "./event-guest.css";
import "./event-designs.css";

export const metadata: Metadata = {
  title: "The Event Book | Shared Memories",
  description: "A private event memory collection by The Event Book.",
  robots: { index: false, follow: false, noarchive: true },
};

export default function PublicEventLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return children;
}
