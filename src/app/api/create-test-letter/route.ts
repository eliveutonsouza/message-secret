import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { SecurityService } from "@/lib/services/security-service";
import { nanoid } from "nanoid";

export async function POST() {
  try {
    // Criar uma carta de teste com senha e limite
    const testLetter = await prisma.letter.create({
      data: {
        userId: "test-user-id", // ID de teste
        title: "Carta de Teste com Senha",
        content:
          "Esta é uma carta de teste com senha e limite de visualizações.",
        releaseDate: new Date(Date.now() + 24 * 60 * 60 * 1000), // Amanhã
        uniqueLink: nanoid(12),
        status: "ACTIVE",
        paymentStatus: "PAID",
        accessPassword: await SecurityService.hashPassword("123456"),
        maxViews: 3,
        viewCount: 0,
      },
    });

    return NextResponse.json({
      success: true,
      letter: {
        id: testLetter.id,
        title: testLetter.title,
        uniqueLink: testLetter.uniqueLink,
        hasPassword: !!testLetter.accessPassword,
        maxViews: testLetter.maxViews,
        viewCount: testLetter.viewCount,
      },
    });
  } catch (error) {
    console.error("Erro ao criar carta de teste:", error);
    return NextResponse.json(
      { error: "Erro interno do servidor" },
      { status: 500 }
    );
  }
}
