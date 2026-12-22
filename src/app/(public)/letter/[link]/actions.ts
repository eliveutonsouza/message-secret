"use server";

import {
  SecurityService,
  type OpenLetterResult,
} from "@/lib/services/security-service";
import { z } from "zod";

const openLetterSchema = z.object({
  uniqueLink: z.string().min(1).max(50),
  password: z.string().max(100).optional(),
});

export async function openLetterAction(
  uniqueLink: string,
  password?: string
): Promise<OpenLetterResult> {
  const validatedData = openLetterSchema.safeParse({ uniqueLink, password });
  if (!validatedData.success) {
    return { success: false, error: "Dados inválidos" };
  }

  try {
    return await SecurityService.openLetter(
      validatedData.data.uniqueLink,
      validatedData.data.password
    );
  } catch (error) {
    console.error("Erro ao abrir carta:", error);
    return { success: false, error: "Erro ao abrir carta. Tente novamente." };
  }
}
