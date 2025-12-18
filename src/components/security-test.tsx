"use client";

import { useState } from "react";
import { CosmicButton } from "@/components/ui/cosmic-button";
import { Input } from "@/components/ui/input";

interface TestResult {
  letter: {
    id: string;
    title: string | null;
    uniqueLink: string;
    status: string;
    paymentStatus: string;
    hasPassword: boolean;
    maxViews: number | null;
    viewCount: number;
    expiresAt: Date | null;
    releaseDate: Date;
  };
  accessCheck: {
    canAccess: boolean;
    reason?: string;
    requiresPassword?: boolean;
  };
}

interface SecurityTestData {
  totalLetters: number;
  testResults: TestResult[];
}

interface TestLetter {
  id: string;
  title: string;
  uniqueLink: string;
  hasPassword: boolean;
  maxViews: number;
  viewCount: number;
}

interface LetterStatus {
  id: string;
  title: string | null;
  status: string;
  paymentStatus: string;
  releaseDate: string;
  createdAt: string;
  updatedAt: string;
  hasPassword: boolean;
  maxViews: number | null;
  viewCount: number;
  expiresAt: string | null;
  userId: string;
}

interface ActivationResult {
  success: boolean;
  message: string;
  letter: {
    id: string;
    title: string | null;
    status: string;
    paymentStatus: string;
    releaseDate: string;
    updatedAt: string;
  };
}

interface PasswordData {
  statistics: {
    totalLetters: number;
    lettersWithPassword: number;
    percentageWithPassword: string;
  };
  letters: Array<{
    id: string;
    title: string | null;
    uniqueLink: string;
    hasPassword: boolean;
    passwordLength: number;
    passwordPreview: string | null;
    status: string;
    paymentStatus: string;
    createdAt: string;
    updatedAt: string;
  }>;
}

export function SecurityTest() {
  const [testResults, setTestResults] = useState<SecurityTestData | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [testLetter, setTestLetter] = useState<TestLetter | null>(null);
  const [letterId, setLetterId] = useState("");
  const [letterStatus, setLetterStatus] = useState<LetterStatus | null>(null);
  const [activationResult, setActivationResult] =
    useState<ActivationResult | null>(null);
  const [passwordData, setPasswordData] = useState<PasswordData | null>(null);

  const runSecurityTest = async () => {
    setIsLoading(true);
    try {
      const response = await fetch("/api/test-security");
      if (response.ok) {
        const data = await response.json();
        setTestResults(data);
        console.log("🔍 Resultados do teste de segurança:", data);
      } else {
        console.error("Erro ao executar teste");
      }
    } catch (error) {
      console.error("Erro:", error);
    } finally {
      setIsLoading(false);
    }
  };

  const createTestLetter = async () => {
    setIsLoading(true);
    try {
      const response = await fetch("/api/create-test-letter", {
        method: "POST",
      });
      if (response.ok) {
        const data = await response.json();
        setTestLetter(data.letter);
        console.log("✅ Carta de teste criada:", data.letter);
      } else {
        console.error("Erro ao criar carta de teste");
      }
    } catch (error) {
      console.error("Erro:", error);
    } finally {
      setIsLoading(false);
    }
  };

  const checkLetterStatus = async () => {
    if (!letterId.trim()) return;

    setIsLoading(true);
    try {
      const response = await fetch(`/api/letter/status/${letterId}`);
      if (response.ok) {
        const data = await response.json();
        setLetterStatus(data.letter);
        console.log("📊 Status da carta:", data.letter);
      } else {
        console.error("Erro ao verificar status");
      }
    } catch (error) {
      console.error("Erro:", error);
    } finally {
      setIsLoading(false);
    }
  };

  const activateLetter = async () => {
    if (!letterId.trim()) return;

    setIsLoading(true);
    try {
      const response = await fetch(`/api/letter/activate/${letterId}`, {
        method: "POST",
      });
      if (response.ok) {
        const data = await response.json();
        setActivationResult(data);
        console.log("✅ Carta ativada:", data);
        // Recarregar status da carta
        await checkLetterStatus();
      } else {
        console.error("Erro ao ativar carta");
      }
    } catch (error) {
      console.error("Erro:", error);
    } finally {
      setIsLoading(false);
    }
  };

  const checkPasswords = async () => {
    setIsLoading(true);
    try {
      const response = await fetch("/api/debug/passwords");
      if (response.ok) {
        const data = await response.json();
        setPasswordData(data);
        console.log("🔐 Dados de senhas:", data);
      } else {
        console.error("Erro ao verificar senhas");
      }
    } catch (error) {
      console.error("Erro:", error);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="fixed top-4 right-4 bg-black/80 text-white p-4 rounded-lg text-sm font-mono z-50 max-w-md">
      <div className="mb-3">
        <h3 className="text-blue-400 font-bold mb-2">🔒 Teste de Segurança</h3>
        <p className="text-gray-300 text-xs mb-2">
          Teste se as cartas têm senha e limite de visualizações
        </p>
      </div>

      <div className="space-y-2">
        <CosmicButton
          onClick={createTestLetter}
          disabled={isLoading}
          className="w-full text-xs bg-green-600 hover:bg-green-700"
        >
          {isLoading ? "Criando..." : "Criar Carta de Teste"}
        </CosmicButton>

        <CosmicButton
          onClick={runSecurityTest}
          disabled={isLoading}
          className="w-full text-xs"
        >
          {isLoading ? "Testando..." : "Executar Teste"}
        </CosmicButton>

        <CosmicButton
          onClick={checkPasswords}
          disabled={isLoading}
          className="w-full text-xs bg-red-600 hover:bg-red-700"
        >
          {isLoading ? "Verificando..." : "Verificar Senhas"}
        </CosmicButton>

        <div className="flex gap-2">
          <Input
            type="text"
            placeholder="ID da carta"
            value={letterId}
            onChange={(e) => setLetterId(e.target.value)}
            className="text-xs bg-gray-800 border-gray-600 text-white"
          />
          <CosmicButton
            onClick={checkLetterStatus}
            disabled={isLoading || !letterId.trim()}
            className="text-xs bg-purple-600 hover:bg-purple-700"
          >
            Verificar
          </CosmicButton>
        </div>

        <CosmicButton
          onClick={activateLetter}
          disabled={isLoading || !letterId.trim()}
          className="w-full text-xs bg-orange-600 hover:bg-orange-700"
        >
          {isLoading ? "Ativando..." : "Ativar Carta"}
        </CosmicButton>

        {testLetter && (
          <div className="mt-4 p-2 bg-green-900/30 rounded text-green-300 text-xs">
            <div className="font-bold">✅ Carta de Teste Criada</div>
            <div>Link: /letter/{testLetter.uniqueLink}</div>
            <div>Senha: 123456</div>
            <div>Limite: {testLetter.maxViews} visualizações</div>
          </div>
        )}

        {passwordData && (
          <div className="mt-4 p-2 bg-red-900/30 rounded text-red-300 text-xs">
            <div className="font-bold">🔐 Estatísticas de Senhas</div>
            <div>Total de cartas: {passwordData.statistics.totalLetters}</div>
            <div>Com senha: {passwordData.statistics.lettersWithPassword}</div>
            <div>
              Percentual: {passwordData.statistics.percentageWithPassword}%
            </div>
            <div className="mt-2 font-bold">Cartas com Senha:</div>
            {passwordData.letters.map((letter, index) => (
              <div key={index} className="mt-1 text-xs">
                <div>ID: {letter.id}</div>
                <div>Título: {letter.title || "Sem título"}</div>
                <div>Hash: {letter.passwordPreview}</div>
                <div>Tamanho: {letter.passwordLength} chars</div>
                <div>
                  Status: {letter.status} | Pagamento: {letter.paymentStatus}
                </div>
              </div>
            ))}
          </div>
        )}

        {activationResult && (
          <div className="mt-4 p-2 bg-orange-900/30 rounded text-orange-300 text-xs">
            <div className="font-bold">✅ Carta Ativada</div>
            <div>Título: {activationResult.letter.title}</div>
            <div>Status: {activationResult.letter.status}</div>
            <div>Pagamento: {activationResult.letter.paymentStatus}</div>
          </div>
        )}

        {letterStatus && (
          <div className="mt-4 p-2 bg-purple-900/30 rounded text-purple-300 text-xs">
            <div className="font-bold">📊 Status da Carta</div>
            <div>Título: {letterStatus.title || "Sem título"}</div>
            <div>Status: {letterStatus.status}</div>
            <div>Pagamento: {letterStatus.paymentStatus}</div>
            <div>
              Liberação: {new Date(letterStatus.releaseDate).toLocaleString()}
            </div>
            <div>
              Criada: {new Date(letterStatus.createdAt).toLocaleString()}
            </div>
            <div>
              Atualizada: {new Date(letterStatus.updatedAt).toLocaleString()}
            </div>
            <div>Senha: {letterStatus.hasPassword ? "✅" : "❌"}</div>
            <div>
              Limite:{" "}
              {letterStatus.maxViews
                ? `${letterStatus.viewCount}/${letterStatus.maxViews}`
                : "❌"}
            </div>
          </div>
        )}

        {testResults && (
          <div className="mt-4 space-y-2">
            <div className="text-xs p-2 bg-blue-900/30 rounded text-blue-300">
              Total de cartas: {testResults.totalLetters}
            </div>

            {testResults.testResults.map(
              (result: TestResult, index: number) => (
                <div key={index} className="text-xs p-2 bg-gray-900/30 rounded">
                  <div className="font-bold text-yellow-300">
                    {result.letter.title || "Sem título"}
                  </div>
                  <div className="text-gray-300">
                    Senha: {result.letter.hasPassword ? "✅" : "❌"}
                  </div>
                  <div className="text-gray-300">
                    Limite:{" "}
                    {result.letter.maxViews
                      ? `${result.letter.viewCount}/${result.letter.maxViews}`
                      : "❌"}
                  </div>
                  <div className="text-gray-300">
                    Status: {result.letter.status} | Pagamento:{" "}
                    {result.letter.paymentStatus}
                  </div>
                  <div
                    className={`text-xs ${result.accessCheck.canAccess ? "text-green-300" : "text-red-300"}`}
                  >
                    Acesso:{" "}
                    {result.accessCheck.canAccess
                      ? "✅ Permitido"
                      : `❌ ${result.accessCheck.reason}`}
                  </div>
                </div>
              )
            )}
          </div>
        )}
      </div>
    </div>
  );
}
