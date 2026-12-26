import { redirect } from "next/navigation";
import AuthForm from "@/components/AuthForm";
import { getCurrentUser } from "@/lib/auth";
import { isDemoSeedEnabled } from "@/lib/seed";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Entrar",
};

export default async function LoginPage(props: {
  searchParams: Promise<{ next?: string }>;
}) {
  const user = await getCurrentUser();
  if (user) redirect("/painel");
  const params = await props.searchParams;
  return <AuthForm mode="login" nextPath={params.next} showDemoLogin={isDemoSeedEnabled()} />;
}
