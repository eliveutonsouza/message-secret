import type { User, Letter, PaymentStatus } from "@prisma/client";

export type { User, Letter, PaymentStatus };

// Carta como o dono a recebe: o hash da senha nunca sai do servidor
export type OwnerLetter = Omit<Letter, "accessPassword">;

export type CreateLetterData = {
  userId: string;
  title?: string;
  content: string;
  releaseDate: Date;
  uniqueLink: string;
  accessPassword?: string;
  maxViews?: number;
  expiresAt?: Date;
};

export type UpdateLetterData = Partial<{
  title: string;
  content: string;
  releaseDate: Date;
  isFavorite: boolean;
  accessPassword: string | null;
  maxViews: number | null;
  expiresAt: Date | null;
}>;
