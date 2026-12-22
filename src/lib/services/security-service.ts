import { prisma } from "@/lib/prisma";
import { Prisma } from "@prisma/client";
import { hash, compare } from "bcryptjs";

// Nenhum destes estados carrega o texto da carta: ele só sai por openLetter
export type LetterAccess =
  | { state: "not-found" }
  | { state: "denied"; reason: string }
  | {
      state: "waiting";
      title: string | null;
      releaseDate: Date;
      createdAt: Date;
    }
  | { state: "password"; title: string | null }
  | { state: "ready" };

export type OpenedLetter = {
  title: string | null;
  content: string;
  releaseDate: Date;
  viewCount: number;
};

export type OpenLetterResult =
  | { success: true; letter: OpenedLetter }
  | { success: false; error: string };

const VIEW_LIMIT_REACHED = "Limite de visualizações atingido";

export class SecurityService {
  // Verificar em que ponto a carta está para quem tem o link
  static async getLetterAccess(uniqueLink: string): Promise<LetterAccess> {
    const { access } = await this.checkAccess(uniqueLink);
    return access;
  }

  // Única saída do texto da carta para quem recebe
  static async openLetter(
    uniqueLink: string,
    password?: string
  ): Promise<OpenLetterResult> {
    const { access, letter } = await this.checkAccess(uniqueLink);

    if (!letter) {
      return { success: false, error: "Carta não encontrada" };
    }
    if (access.state === "denied") {
      return { success: false, error: access.reason };
    }
    if (access.state === "waiting") {
      return { success: false, error: "Carta ainda não foi liberada" };
    }
    if (letter.accessPassword) {
      if (!password) {
        return { success: false, error: "Senha necessária" };
      }
      if (!(await compare(password, letter.accessPassword))) {
        return { success: false, error: "Senha incorreta" };
      }
    }

    try {
      // As condições se repetem no banco para que acessos simultâneos não
      // passem do limite e o texto nunca seja lido antes da data
      const opened = await prisma.letter.update({
        where: {
          id: letter.id,
          status: "ACTIVE",
          paymentStatus: "PAID",
          releaseDate: { lte: new Date() },
          ...(letter.maxViews && { viewCount: { lt: letter.maxViews } }),
        },
        data: { viewCount: { increment: 1 } },
        select: {
          title: true,
          content: true,
          releaseDate: true,
          viewCount: true,
        },
      });

      return { success: true, letter: opened };
    } catch (error) {
      // P2025: a carta deixou de atender às condições entre as duas consultas
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === "P2025"
      ) {
        return { success: false, error: VIEW_LIMIT_REACHED };
      }
      throw error;
    }
  }

  private static async checkAccess(uniqueLink: string) {
    const letter = await prisma.letter.findUnique({
      where: { uniqueLink },
      select: {
        id: true,
        title: true,
        status: true,
        paymentStatus: true,
        accessPassword: true,
        maxViews: true,
        viewCount: true,
        expiresAt: true,
        releaseDate: true,
        createdAt: true,
      },
    });

    const getAccess = (): LetterAccess => {
      if (!letter) {
        return { state: "not-found" };
      }
      if (letter.status !== "ACTIVE") {
        return { state: "denied", reason: "Carta não está ativa" };
      }
      if (letter.paymentStatus !== "PAID") {
        return { state: "denied", reason: "Pagamento pendente" };
      }

      const now = new Date();
      if (letter.expiresAt && now > letter.expiresAt) {
        return { state: "denied", reason: "Link expirado" };
      }
      if (letter.maxViews && letter.viewCount >= letter.maxViews) {
        return { state: "denied", reason: VIEW_LIMIT_REACHED };
      }
      if (now < letter.releaseDate) {
        return {
          state: "waiting",
          title: letter.title,
          releaseDate: letter.releaseDate,
          createdAt: letter.createdAt,
        };
      }
      if (letter.accessPassword) {
        return { state: "password", title: letter.title };
      }
      return { state: "ready" };
    };

    return { access: getAccess(), letter };
  }

  // Gerar hash de senha
  static async hashPassword(password: string): Promise<string> {
    return await hash(password, 12);
  }
}
