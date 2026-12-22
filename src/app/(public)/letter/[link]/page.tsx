import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { LetterOpener } from "./letter-opener";
import { PasswordScreen } from "./password-screen";
import { AccessDeniedScreen } from "./access-denied-screen";
import { WaitingScreen } from "./waiting-screen";
import { SecurityService } from "@/lib/services/security-service";

interface LetterPageProps {
  params: Promise<{ link: string }>;
}

// O link da carta é secreto e não deve aparecer em buscadores
export const metadata: Metadata = {
  robots: { index: false, follow: false },
};

export default async function LetterPage({ params }: LetterPageProps) {
  const { link } = await params;
  const access = await SecurityService.getLetterAccess(link);

  switch (access.state) {
    case "not-found":
      notFound();
    case "denied":
      return <AccessDeniedScreen reason={access.reason} />;
    case "waiting":
      return (
        <WaitingScreen
          letter={{
            title: access.title,
            releaseDate: access.releaseDate,
            createdAt: access.createdAt,
          }}
        />
      );
    case "password":
      return <PasswordScreen uniqueLink={link} title={access.title} />;
    case "ready":
      return <LetterOpener uniqueLink={link} />;
  }
}
