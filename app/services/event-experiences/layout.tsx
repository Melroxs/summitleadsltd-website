import { pageMetadata } from "@/lib/metadata";
import "./event-book.css";

export const metadata = pageMetadata(
  "The Event Book | Digital Event Memory Experiences",
  "Personalised digital memory experiences for weddings, matric dances, birthdays and corporate events. Bring guest photos, videos and messages together in one shared event collection.",
);

export default function EventExperiencesLayout({ children }: { children: React.ReactNode }) {
  return children;
}
