import { redirect } from "next/navigation";

export default function NewJobRedirect() {
  redirect("/jobs?tab=post");
}