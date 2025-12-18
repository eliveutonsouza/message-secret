"use client";

import { useState } from "react";
import { CosmicButton } from "@/components/ui/cosmic-button";

export function CookieTest() {
  const [isAuthorized, setIsAuthorized] = useState<boolean | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  const testLetterId = "test-letter-123";

  const handleAuthorize = async () => {
    setIsLoading(true);
    try {
      const response = await fetch("/api/letter/authorize", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ letterId: testLetterId }),
      });

      if (response.ok) {
        console.log("Carta autorizada com sucesso!");
        await checkAuthorization();
      } else {
        console.error("Erro ao autorizar:", await response.text());
      }
    } catch (error) {
      console.error("Erro:", error);
    } finally {
      setIsLoading(false);
    }
  };

  const checkAuthorization = async () => {
    try {
      const response = await fetch(
        `/api/letter/authorize?letterId=${testLetterId}`
      );
      if (response.ok) {
        const data = await response.json();
        setIsAuthorized(data.authorized);
        console.log("Autorizado:", data.authorized);
      } else {
        console.error("Erro ao verificar autorização");
      }
    } catch (error) {
      console.error("Erro ao verificar autorização:", error);
    }
  };

  return (
    <div className="fixed top-4 left-4 bg-black/80 text-white p-4 rounded-lg text-sm font-mono z-50 max-w-xs">
      <div className="mb-3">
        <h3 className="text-green-400 font-bold mb-2">🧪 Teste de Cookies</h3>
        <p className="text-gray-300 text-xs mb-2">
          Teste se os cookies estão funcionando
        </p>
      </div>

      <div className="space-y-2">
        <CosmicButton
          onClick={handleAuthorize}
          disabled={isLoading}
          className="w-full text-xs"
        >
          {isLoading ? "Autorizando..." : "Autorizar Carta"}
        </CosmicButton>

        <CosmicButton
          onClick={checkAuthorization}
          className="w-full text-xs bg-purple-600 hover:bg-purple-700"
        >
          Verificar Autorização
        </CosmicButton>

        {isAuthorized !== null && (
          <div
            className={`text-xs p-2 rounded ${
              isAuthorized
                ? "bg-green-900/30 text-green-300"
                : "bg-red-900/30 text-red-300"
            }`}
          >
            Status: {isAuthorized ? "✅ Autorizado" : "❌ Não Autorizado"}
          </div>
        )}
      </div>
    </div>
  );
}
