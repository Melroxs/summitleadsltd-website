import { redirect } from "next/navigation";

export const metadata = {
  title: "The Grand Ballroom Wedding Experience | The Event Book",
  description: "Explore the Grand Ballroom wedding experience by Summit Leads.",
};

export default function EventBookConceptArchivePage() {
  redirect("/services/event-experiences/concepts/grand-celebration");
}
