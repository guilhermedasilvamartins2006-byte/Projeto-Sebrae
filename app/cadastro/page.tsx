import { redirect } from "next/navigation";
import AuthForm from "@/components/AuthForm";
import { getCurrentUser } from "@/lib/auth";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Criar conta",
};

export default async function CadastroPage() {
  const user = await getCurrentUser();
  if (user) redirect("/painel");
  return <AuthForm mode="register" />;
}
