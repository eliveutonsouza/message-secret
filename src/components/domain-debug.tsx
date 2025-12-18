"use client";

import { useDomain } from "@/lib/hooks/use-domain";

export function DomainDebug() {
  const domain = useDomain();

  if (process.env.NODE_ENV !== "development") {
    return null;
  }

  return (
    <div className="fixed bottom-4 right-4 bg-black/80 text-white p-3 rounded-lg text-xs font-mono z-50">
      <div>🌐 Domínio Detectado:</div>
      <div className="text-green-400">{domain}</div>
      <div className="text-gray-400 mt-1">Ambiente: {process.env.NODE_ENV}</div>
    </div>
  );
}
