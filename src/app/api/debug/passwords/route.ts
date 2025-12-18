import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET() {
  try {
    // Buscar todas as cartas que têm senha
    const lettersWithPasswords = await prisma.letter.findMany({
      where: {
        accessPassword: {
          not: null,
        },
      },
      select: {
        id: true,
        title: true,
        uniqueLink: true,
        accessPassword: true,
        status: true,
        paymentStatus: true,
        createdAt: true,
        updatedAt: true,
      },
    });

    // Buscar estatísticas gerais
    const totalLetters = await prisma.letter.count();
    const lettersWithPassword = await prisma.letter.count({
      where: {
        accessPassword: {
          not: null,
        },
      },
    });

    return NextResponse.json({
      success: true,
      statistics: {
        totalLetters,
        lettersWithPassword,
        percentageWithPassword:
          totalLetters > 0
            ? ((lettersWithPassword / totalLetters) * 100).toFixed(2)
            : 0,
      },
      letters: lettersWithPasswords.map((letter) => ({
        id: letter.id,
        title: letter.title,
        uniqueLink: letter.uniqueLink,
        hasPassword: !!letter.accessPassword,
        passwordLength: letter.accessPassword?.length || 0,
        passwordPreview: letter.accessPassword
          ? `${letter.accessPassword.substring(0, 10)}...`
          : null,
        status: letter.status,
        paymentStatus: letter.paymentStatus,
        createdAt: letter.createdAt,
        updatedAt: letter.updatedAt,
      })),
    });
  } catch (error) {
    console.error("Erro ao buscar senhas:", error);
    return NextResponse.json(
      { error: "Erro interno do servidor" },
      { status: 500 }
    );
  }
}
