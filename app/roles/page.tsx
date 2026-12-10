import type { Metadata } from "next";
import { RoleOverlayForm } from "@/components/role-overlay-form";

export const metadata: Metadata = {
  title: "Create a role overlay",
  description: "Paste a job posting link and open a TalkToBen chat framed for that role.",
};

/** Form that creates a role overlay and redirects to it. */
export default function RolesPage() {
  return <RoleOverlayForm />;
}
