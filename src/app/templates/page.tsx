import { redirect } from "next/navigation";

// The old game template gallery is no longer a destination. Anyone who
// follows an old bookmark lands on the website template picker instead.
export default function TemplatesPage() {
  redirect("/dashboard/new");
}
