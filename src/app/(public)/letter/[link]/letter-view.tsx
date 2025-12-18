"use client";

import { useState, useEffect, useMemo } from "react";
import { format } from "date-fns";
import { ptBR } from "date-fns/locale";
import {
  Calendar,
  Heart,
  Copy,
  Clock,
  Share2,
  Sparkles,
  Lock,
  Eye,
} from "lucide-react";
import Link from "next/link";
import { CosmicButton } from "@/components/ui/cosmic-button";
import { CosmicProgress } from "@/components/ui/cosmic-progress";
import { CosmicSeparator } from "@/components/ui/cosmic-separator";
import { toast } from "sonner";
import type { Letter } from "@prisma/client";
import { PaymentStatus } from "@prisma/client";

interface LetterViewProps {
  letter: Letter;
}

export function LetterView({ letter }: LetterViewProps) {
  const [timeLeft, setTimeLeft] = useState<number>(0);
  const [canBeViewed, setCanBeViewed] = useState(false);
  const [origin, setOrigin] = useState("");

  const releaseDate = useMemo(
    () => new Date(letter.releaseDate),
    [letter.releaseDate]
  );
  const formattedDate = format(
    releaseDate,
    "dd 'de' MMMM 'de' yyyy 'às' HH:mm",
    {
      locale: ptBR,
    }
  );

  useEffect(() => {
    setOrigin(window.location.origin);
  }, []);

  // Efeito para autorizar carta e incrementar contador quando carregada
  useEffect(() => {
    const handleLetterAccess = async () => {
      try {
        // Autorizar carta na sessão
        await fetch("/api/letter/authorize", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({ letterId: letter.id }),
        });

        // Incrementar contador de visualizações
        await fetch("/api/letter/increment-view", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({ letterId: letter.id }),
        });
      } catch (error) {
        console.error("Erro ao processar acesso à carta:", error);
      }
    };

    // Só executar quando a carta pode ser visualizada
    if (canBeViewed) {
      handleLetterAccess();
    }
  }, [canBeViewed, letter.id]);

  useEffect(() => {
    const calculateTimeLeft = () => {
      const now = new Date().getTime();
      const releaseTime = releaseDate.getTime();
      const difference = releaseTime - now;

      if (difference > 0) {
        setTimeLeft(difference);
        setCanBeViewed(false);
      } else {
        setTimeLeft(0);
        setCanBeViewed(true);
      }
    };

    calculateTimeLeft();
    const timer = setInterval(calculateTimeLeft, 1000);

    return () => clearInterval(timer);
  }, [releaseDate]);

  const formatTimeLeft = (milliseconds: number) => {
    const days = Math.floor(milliseconds / (1000 * 60 * 60 * 24));
    const hours = Math.floor(
      (milliseconds % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60)
    );
    const minutes = Math.floor((milliseconds % (1000 * 60 * 60)) / (1000 * 60));
    const seconds = Math.floor((milliseconds % (1000 * 60)) / 1000);

    if (days > 0) return `${days}d ${hours}h ${minutes}m`;
    if (hours > 0) return `${hours}h ${minutes}m ${seconds}s`;
    if (minutes > 0) return `${minutes}m ${seconds}s`;
    return `${seconds}s`;
  };

  const copyShareLink = async () => {
    if (!origin) return;

    const shareUrl = `${origin}/letter/${letter.uniqueLink}`;
    try {
      await navigator.clipboard.writeText(shareUrl);
      toast.success("Link copiado para a área de transferência!");
    } catch {
      toast.error("Erro ao copiar link");
    }
  };

  // Verifica se a carta pode ser visualizada
  if (letter.paymentStatus !== PaymentStatus.PAID) {
    return (
      <div className="max-w-4xl mx-auto py-8 px-4">
        <div className="bg-gradient-to-r from-red-900/50 via-red-800/50 to-red-900/50 rounded-xl p-8 border border-red-700/50 text-center">
          <Lock className="h-16 w-16 text-red-400 mx-auto mb-4" />
          <h2 className="text-2xl font-bold text-red-200 mb-4">
            Carta Não Ativada
          </h2>
          <p className="text-red-300 mb-6">
            Esta carta ainda não foi ativada. O pagamento pode estar pendente.
          </p>
          <CosmicSeparator className="my-6" />
          <Link href="/">
            <CosmicButton>Criar Minha Carta</CosmicButton>
          </Link>
        </div>
      </div>
    );
  }

  const totalDuration =
    releaseDate.getTime() - new Date(letter.createdAt).getTime();
  const elapsed = totalDuration - timeLeft;
  const progressPercentage =
    totalDuration > 0 ? (elapsed / totalDuration) * 100 : 100;

  return (
    <div className="max-w-4xl mx-auto py-8 px-4">
      {/* Cabeçalho da carta */}
      <div className="text-center space-y-4 mb-8">
        {letter.title && (
          <h1 className="text-3xl font-bold text-white">{letter.title}</h1>
        )}
        <div className="flex items-center justify-center gap-6 text-purple-200 text-sm">
          <div className="flex items-center gap-2">
            <Calendar className="h-5 w-5" />
            <span>Liberação: {formattedDate}</span>
          </div>
          {letter.isFavorite && (
            <div className="flex items-center gap-2">
              <Heart className="h-5 w-5 fill-red-400 text-red-400" />
              <span>Favorita</span>
            </div>
          )}
        </div>
      </div>

      {/* Countdown */}
      {!canBeViewed ? (
        <div className="bg-gradient-to-r from-purple-900/50 via-purple-800/50 to-blue-900/50 rounded-xl p-8 border border-purple-700/50 mb-8">
          <div className="text-center">
            <div className="flex items-center justify-center gap-3 text-purple-200 mb-4">
              <Clock className="h-8 w-8" />
              <span className="text-xl font-medium">Liberação em:</span>
            </div>
            <div className="text-4xl font-bold text-white mb-4">
              {formatTimeLeft(timeLeft)}
            </div>
            <p className="text-purple-300">
              A carta será liberada automaticamente na data e horário
              especificados
            </p>
          </div>
        </div>
      ) : null}

      {/* Conteúdo da carta */}
      <div className="bg-gradient-to-r from-purple-900/50 via-purple-800/50 to-blue-900/50 rounded-xl p-8 border border-purple-700/50 shadow-xl mb-8">
        {!canBeViewed ? (
          // Skeleton do conteúdo quando não pode ser visualizada
          <div className="space-y-4">
            <div className="h-6 bg-purple-700/50 rounded animate-pulse"></div>
            <div className="h-6 bg-purple-700/50 rounded animate-pulse w-3/4"></div>
            <div className="h-6 bg-purple-700/50 rounded animate-pulse w-5/6"></div>
            <div className="h-6 bg-purple-700/50 rounded animate-pulse w-2/3"></div>
            <div className="h-6 bg-purple-700/50 rounded animate-pulse w-4/5"></div>
            <div className="h-6 bg-purple-700/50 rounded animate-pulse w-3/5"></div>
            <div className="h-6 bg-purple-700/50 rounded animate-pulse w-7/8"></div>
            <div className="h-6 bg-purple-700/50 rounded animate-pulse w-1/2"></div>
          </div>
        ) : (
          // Conteúdo real quando liberada
          <div className="text-center">
            <div className="flex items-center justify-center gap-3 text-purple-200 mb-6">
              <Sparkles className="h-8 w-8" />
              <span className="text-xl font-medium">Carta Liberada!</span>
            </div>
            <div className="prose prose-invert max-w-none">
              <div
                className="text-purple-100 text-lg leading-relaxed whitespace-pre-wrap"
                dangerouslySetInnerHTML={{
                  __html: letter.content.replace(/\n/g, "<br />"),
                }}
              />
            </div>
          </div>
        )}

        {!canBeViewed && (
          <div className="text-center text-purple-300 text-lg mt-8">
            ✨ Conteúdo oculto até a data de liberação ✨
          </div>
        )}
      </div>

      {/* Progresso da jornada temporal */}
      {!canBeViewed && (
        <div className="bg-gradient-to-r from-purple-900/30 via-purple-800/30 to-blue-900/30 rounded-xl p-6 border border-purple-700/30 mb-8">
          <div className="mb-4">
            <div className="flex justify-between text-sm text-purple-400 mb-2">
              <span>Progresso da jornada temporal</span>
              <span>{progressPercentage.toFixed(1)}%</span>
            </div>
            <CosmicProgress value={progressPercentage} className="h-3" />
          </div>
          <p className="text-purple-300 text-sm text-center">
            💡 Compartilhe este link com quem você quer que leia a carta quando
            ela for liberada!
          </p>
        </div>
      )}

      {/* Informações da carta quando liberada */}
      {canBeViewed && (
        <div className="bg-gradient-to-r from-green-900/30 via-emerald-800/30 to-green-900/30 rounded-xl p-6 border border-green-700/30 mb-8">
          <div className="flex items-center justify-center gap-4 text-green-300 text-sm">
            <div className="flex items-center gap-2">
              <Calendar className="h-4 w-4" />
              <span>Liberada em: {formattedDate}</span>
            </div>
            {letter.viewCount > 0 && (
              <div className="flex items-center gap-2">
                <Eye className="h-4 w-4" />
                <span>Visualizada {letter.viewCount} vez(es)</span>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Link de compartilhamento */}
      <div className="bg-gradient-to-r from-purple-900/30 via-purple-800/30 to-blue-900/30 rounded-xl p-6 border border-purple-700/30 mb-8">
        <div className="flex items-center justify-between">
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 mb-2">
              <Share2 className="h-5 w-5 text-purple-300" />
              <p className="text-purple-200 font-medium">
                Link de compartilhamento:
              </p>
            </div>
            <p className="text-purple-300 text-sm break-all">
              {origin
                ? `${origin}/letter/${letter.uniqueLink}`
                : "Carregando..."}
            </p>
          </div>
          <CosmicButton
            variant="cosmic-outline"
            onClick={copyShareLink}
            className="text-purple-300 hover:text-purple-200 ml-4"
            disabled={!origin}
          >
            <Copy className="h-5 w-5" />
          </CosmicButton>
        </div>
      </div>

      {/* Botões de ação */}
      <div className="flex flex-col sm:flex-row gap-4">
        <CosmicButton
          onClick={() => {
            if (navigator.share) {
              navigator.share({
                title: letter.title || "Carta Cósmica",
                text: "Recebi uma carta cósmica para você!",
                url: `${origin}/letter/${letter.uniqueLink}`,
              });
            } else {
              copyShareLink();
            }
          }}
          className="flex-1"
        >
          <Share2 className="h-4 w-4 mr-2" />
          Compartilhar
        </CosmicButton>

        <Link href="/" className="flex-1">
          <CosmicButton variant="cosmic-outline" className="w-full">
            <Sparkles className="h-4 w-4 mr-2" />
            Criar Minha Carta
          </CosmicButton>
        </Link>
      </div>
    </div>
  );
}
