"use client";

import { useEffect, useState } from "react";

export function useDomain() {
  const [domain, setDomain] = useState<string>("");

  useEffect(() => {
    // Detectar domínio automaticamente no lado do cliente
    const detectedDomain = detectClientDomain();
    setDomain(detectedDomain);
  }, []);

  return domain;
}

function detectClientDomain(): string {
  // No lado do cliente, sempre usa a URL atual
  if (typeof window !== "undefined") {
    return window.location.origin;
  }

  // Fallback para desenvolvimento
  return "http://localhost:3000";
}

// Função utilitária para obter o domínio atual
export function getCurrentDomain(): string {
  if (typeof window !== "undefined") {
    return window.location.origin;
  }

  // Se estiver no servidor, retorna uma URL padrão
  return process.env.NEXTAUTH_URL || "http://localhost:3000";
}
