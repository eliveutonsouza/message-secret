import { auth } from "@/auth";
import { redirect } from "next/navigation";

interface AuthGuardProps {
  children: React.ReactNode;
  fallbackUrl?: string;
}

export async function AuthGuard({
  children,
  fallbackUrl = "/login",
}: AuthGuardProps) {
  const session = await auth();

  if (!session) {
    redirect(fallbackUrl);
  }

  return <>{children}</>;
}

// Componente para redirecionar usuários autenticados
interface RedirectIfAuthenticatedProps {
  children: React.ReactNode;
  redirectUrl?: string;
}

export async function RedirectIfAuthenticated({
  children,
  redirectUrl = "/dashboard",
}: RedirectIfAuthenticatedProps) {
  const session = await auth();

  if (session) {
    redirect(redirectUrl);
  }

  return <>{children}</>;
}
