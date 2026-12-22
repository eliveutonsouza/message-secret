import { notFound } from "next/navigation";
import { auth } from "@/auth";
import { LetterService } from "@/lib/services/letter-service";
import { PreviewLetterClient } from "../preview-letter-client";

interface PreviewLetterPageProps {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ session_id?: string }>;
}

export default async function PreviewLetterPage({
  params,
  searchParams,
}: PreviewLetterPageProps) {
  const session = await auth();
  if (!session?.user?.id) return notFound();

  const { id: letterId } = await params;
  if (!letterId) return notFound();

  const letter = await LetterService.getLetterById(letterId);
  if (!letter) return notFound();

  // Verificar se a carta pertence ao usuário
  if (letter.userId !== session.user.id) {
    return notFound();
  }

  // Calcular se pode ser visualizada
  const now = new Date().getTime();
  const releaseTime = new Date(letter.releaseDate).getTime();
  const canBeViewed = now >= releaseTime;
  const timeUntilRelease = Math.max(0, releaseTime - now);

  const { session_id } = await searchParams;

  return (
    <PreviewLetterClient
      letter={{
        id: letter.id,
        title: letter.title,
        releaseDate: letter.releaseDate,
        isFavorite: letter.isFavorite,
        status: letter.status,
        uniqueLink: letter.uniqueLink,
        createdAt: letter.createdAt,
      }}
      canBeViewed={canBeViewed}
      timeUntilRelease={timeUntilRelease}
      sessionId={session_id}
    />
  );
}
