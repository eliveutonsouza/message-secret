import { prisma } from "@/lib/prisma";
import type { CreateLetterData, UpdateLetterData } from "@/lib/types/database";
import type { LetterFiltersInput } from "@/lib/validations";
import { PaymentStatus, LetterStatus } from "@prisma/client";

export class LetterService {
  static async createLetter(data: CreateLetterData) {
    return await prisma.letter.create({
      data,
      omit: { accessPassword: true },
    });
  }

  static async getLettersByUserId(userId: string) {
    return await prisma.letter.findMany({
      where: { userId },
      orderBy: { createdAt: "desc" },
      omit: { accessPassword: true },
    });
  }

  static async getFilteredLetters(userId: string, filters: LetterFiltersInput) {
    const where: {
      userId: string;
      status?: LetterStatus;
      isFavorite?: boolean;
      OR?: Array<{
        title?: { contains: string; mode: "insensitive" };
        content?: { contains: string; mode: "insensitive" };
      }>;
    } = { userId };

    if (filters.status) {
      where.status = filters.status as LetterStatus;
    }

    if (filters.favorite !== undefined) {
      where.isFavorite = filters.favorite;
    }

    if (filters.search) {
      where.OR = [
        { title: { contains: filters.search, mode: "insensitive" } },
        { content: { contains: filters.search, mode: "insensitive" } },
      ];
    }

    return await prisma.letter.findMany({
      where,
      orderBy: { [filters.sortBy]: filters.sortOrder },
      omit: { accessPassword: true },
    });
  }

  static async getLetterByUniqueLink(uniqueLink: string) {
    return await prisma.letter.findUnique({
      where: { uniqueLink },
      omit: { accessPassword: true },
    });
  }

  static async getLetterById(id: string) {
    return await prisma.letter.findUnique({
      where: { id },
      omit: { accessPassword: true },
    });
  }

  // Só altera rascunhos do próprio dono. A checagem fica no banco para que um
  // pagamento confirmado no meio da edição também bloqueie a mudança.
  static async updateDraft(id: string, userId: string, data: UpdateLetterData) {
    const { count } = await prisma.letter.updateMany({
      where: {
        id,
        userId,
        status: LetterStatus.DRAFT,
        paymentStatus: { not: PaymentStatus.PAID },
      },
      data,
    });

    return count > 0;
  }

  static async deleteLetter(id: string) {
    return await prisma.letter.delete({
      where: { id },
    });
  }

  static async toggleFavorite(id: string) {
    const letter = await prisma.letter.findUnique({
      where: { id },
      select: { isFavorite: true },
    });

    if (!letter) {
      throw new Error("Carta não encontrada");
    }

    return await prisma.letter.update({
      where: { id },
      data: { isFavorite: !letter.isFavorite },
      omit: { accessPassword: true },
    });
  }

  static async updatePaymentStatus(
    id: string,
    paymentStatus: PaymentStatus,
    paymentId?: string
  ) {
    return await prisma.letter.update({
      where: { id },
      data: {
        paymentStatus,
        paymentId,
      },
      omit: { accessPassword: true },
    });
  }

  static async getLettersReadyToRelease() {
    const now = new Date();
    return await prisma.letter.findMany({
      where: {
        releaseDate: {
          lte: now,
        },
        paymentStatus: PaymentStatus.PAID,
      },
      omit: { accessPassword: true },
    });
  }

  static async getLetterStats(userId: string) {
    const [total, pending, paid, failed, favorites, drafts, active] =
      await Promise.all([
        prisma.letter.count({ where: { userId } }),
        prisma.letter.count({
          where: { userId, paymentStatus: PaymentStatus.PENDING },
        }),
        prisma.letter.count({
          where: { userId, paymentStatus: PaymentStatus.PAID },
        }),
        prisma.letter.count({
          where: { userId, paymentStatus: PaymentStatus.FAILED },
        }),
        prisma.letter.count({ where: { userId, isFavorite: true } }),
        prisma.letter.count({ where: { userId, status: "DRAFT" } }),
        prisma.letter.count({ where: { userId, status: "ACTIVE" } }),
      ]);

    return { total, pending, paid, failed, favorites, drafts, active };
  }
}
