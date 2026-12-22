"use client";

import { useState, useEffect, useMemo } from "react";
import { format } from "date-fns";
import { ptBR } from "date-fns/locale";
import {
  Calendar,
  Copy,
  Share2,
  Sparkles,
  Eye,
} from "lucide-react";
import Link from "next/link";
import { CosmicButton } from "@/components/ui/cosmic-button";
import { toast } from "sonner";
import type { OpenedLetter } from "@/lib/services/security-service";

interface LetterViewProps {
  letter: OpenedLetter;
  uniqueLink: string;
}

export function LetterView({ letter, uniqueLink }: LetterViewProps) {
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

  const copyShareLink = async () => {
    if (!origin) return;

    const shareUrl = `${origin}/letter/${uniqueLink}`;
    try {
      await navigator.clipboard.writeText(shareUrl);
      toast.success("Link copiado para a área de transferência!");
    } catch {
      toast.error("Erro ao copiar link");
    }
  };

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
        </div>
      </div>

      {/* Conteúdo da carta */}
      <div className="bg-gradient-to-r from-purple-900/50 via-purple-800/50 to-blue-900/50 rounded-xl p-8 border border-purple-700/50 shadow-xl mb-8">
        <div className="text-center">
          <div className="flex items-center justify-center gap-3 text-purple-200 mb-6">
            <Sparkles className="h-8 w-8" />
            <span className="text-xl font-medium">Carta Liberada!</span>
          </div>
          <div className="prose prose-invert max-w-none">
            <div className="text-purple-100 text-lg leading-relaxed whitespace-pre-wrap">
              {letter.content}
            </div>
          </div>
        </div>
      </div>

      {/* Informações da carta */}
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
                ? `${origin}/letter/${uniqueLink}`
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
                url: `${origin}/letter/${uniqueLink}`,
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
