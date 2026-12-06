import { redirect } from "next/navigation";

// Phase 1 : seule la page /styleguide existe. L'accueil arrive en phase 2.
export default function Home() {
  redirect("/styleguide");
}
