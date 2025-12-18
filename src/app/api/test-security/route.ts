import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { SecurityService } from "@/lib/services/security-service";

export async function GET() {
  try {
    // Buscar cartas com senha ou limite de visualizações
    const letters = await prisma.letter.findMany({
      where: {
        OR: [{ accessPassword: { not: null } }, { maxViews: { not: null } }],
      },
      select: {
        id: true,
        title: true,
        uniqueLink: true,
        status: true,
        paymentStatus: true,
        accessPassword: true,
        maxViews: true,
        viewCount: true,
        expiresAt: true,
        releaseDate: true,
      },
    });

    // Testar acesso a cada carta
    const testResults = await Promise.all(
      letters.map(async (letter) => {
        const accessCheck = await SecurityService.canAccessLetter(
          letter.uniqueLink
        );

        return {
          letter: {
            id: letter.id,
            title: letter.title,
            uniqueLink: letter.uniqueLink,
            status: letter.status,
            paymentStatus: letter.paymentStatus,
            hasPassword: !!letter.accessPassword,
            maxViews: letter.maxViews,
            viewCount: letter.viewCount,
            expiresAt: letter.expiresAt,
            releaseDate: letter.releaseDate,
          },
          accessCheck,
        };
      })
    );

    return NextResponse.json({
      totalLetters: letters.length,
      testResults,
    });
  } catch (error) {
    console.error("Erro ao testar segurança:", error);
    return NextResponse.json(
      { error: "Erro interno do servidor" },
      { status: 500 }
    );
  }
}
