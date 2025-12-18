import { prisma } from "@/lib/prisma";
import { hash, compare } from "bcryptjs";
import { createHash } from "crypto";

export class SecurityService {
  // Verificar se uma carta pode ser acessada
  static async canAccessLetter(uniqueLink: string, password?: string | null) {
    const letter = await prisma.letter.findUnique({
      where: { uniqueLink },
      select: {
        id: true,
        status: true,
        paymentStatus: true,
        accessPassword: true,
        maxViews: true,
        viewCount: true,
        expiresAt: true,
        isPublic: true,
        releaseDate: true,
      },
    });

    if (!letter) {
      return { canAccess: false, reason: "Carta não encontrada" };
    }

    console.log("🔍 Verificando acesso à carta:", {
      id: letter.id,
      status: letter.status,
      paymentStatus: letter.paymentStatus,
      hasPassword: !!letter.accessPassword,
      maxViews: letter.maxViews,
      viewCount: letter.viewCount,
      expiresAt: letter.expiresAt,
      releaseDate: letter.releaseDate,
    });

    // Verificar se a carta está ativa
    if (letter.status !== "ACTIVE") {
      return { canAccess: false, reason: "Carta não está ativa" };
    }

    // Verificar se o pagamento foi confirmado
    if (letter.paymentStatus !== "PAID") {
      return { canAccess: false, reason: "Pagamento pendente" };
    }

    // Verificar se a carta expirou
    if (letter.expiresAt && new Date() > letter.expiresAt) {
      return { canAccess: false, reason: "Link expirado" };
    }

    // Verificar se atingiu o limite de visualizações
    if (letter.maxViews && letter.viewCount >= letter.maxViews) {
      console.log(
        `❌ Limite de visualizações atingido: ${letter.viewCount}/${letter.maxViews}`
      );
      return { canAccess: false, reason: "Limite de visualizações atingido" };
    }

    // Verificar se a data de liberação chegou
    if (new Date() < letter.releaseDate) {
      return { canAccess: false, reason: "Carta ainda não foi liberada" };
    }

    // Se tem senha, verificar
    if (letter.accessPassword) {
      if (!password) {
        console.log("🔐 Senha necessária para acesso");
        return {
          canAccess: false,
          reason: "Senha necessária",
          requiresPassword: true,
        };
      }

      const isValidPassword = await compare(password, letter.accessPassword);
      console.log("🔐 Verificação de senha:", { isValidPassword });
      if (!isValidPassword) {
        return { canAccess: false, reason: "Senha incorreta" };
      }
    }

    console.log("✅ Acesso permitido à carta");
    return { canAccess: true };
  }

  // Gerar hash de senha
  static async hashPassword(password: string): Promise<string> {
    return await hash(password, 12);
  }

  // Gerar token de acesso temporário
  static generateAccessToken(
    letterId: string,
    expiresIn: number = 3600
  ): string {
    const timestamp = Date.now();
    const data = `${letterId}:${timestamp}:${expiresIn}`;
    return createHash("sha256").update(data).digest("hex");
  }

  // Verificar se o IP já acessou muitas cartas (proteção contra scraping)
  static async checkIPAccessLimit(): Promise<boolean> {
    // Implementação simples - em produção, usar Redis ou similar
    // Aqui você implementaria a lógica com Redis ou banco de dados
    // Por enquanto, retorna true (permitir acesso)
    return true;
  }
}
