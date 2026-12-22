"use client";

import { useEffect, useRef, useState } from "react";
import { Loader2 } from "lucide-react";
import type { OpenLetterResult } from "@/lib/services/security-service";
import { AccessDeniedScreen } from "./access-denied-screen";
import { openLetterAction } from "./actions";
import { LetterView } from "./letter-view";

interface LetterOpenerProps {
  uniqueLink: string;
}

// O texto é pedido pelo navegador, e não embutido na página, para que robôs de
// pré-visualização de links não gastem o limite de visualizações
export function LetterOpener({ uniqueLink }: LetterOpenerProps) {
  const [result, setResult] = useState<OpenLetterResult | null>(null);
  const hasRequested = useRef(false);

  useEffect(() => {
    if (hasRequested.current) return;
    hasRequested.current = true;

    openLetterAction(uniqueLink)
      .then(setResult)
      .catch(() =>
        setResult({
          success: false,
          error: "Erro ao abrir carta. Tente novamente.",
        })
      );
  }, [uniqueLink]);

  if (!result) {
    return (
      <div className="min-h-screen flex items-center justify-center gap-3 text-purple-200">
        <Loader2 className="h-6 w-6 animate-spin" />
        <span>Abrindo sua carta...</span>
      </div>
    );
  }

  if (!result.success) {
    return <AccessDeniedScreen reason={result.error} />;
  }

  return <LetterView letter={result.letter} uniqueLink={uniqueLink} />;
}
