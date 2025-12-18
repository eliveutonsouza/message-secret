import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;

    // Verificar se a carta existe
    const letter = await prisma.letter.findUnique({
      where: { id },
      select: {
        id: true,
        status: true,
        paymentStatus: true,
      },
    });

    if (!letter) {
      return NextResponse.json(
        { error: "Carta não encontrada" },
        { status: 404 }
      );
    }

    console.log("Ativando carta manualmente:", {
      id,
      statusAtual: letter.status,
      paymentStatusAtual: letter.paymentStatus,
    });

    // Ativar a carta
    const updatedLetter = await prisma.letter.update({
      where: { id },
      data: {
        status: "ACTIVE",
        paymentStatus: "PAID",
      },
      select: {
        id: true,
        title: true,
        status: true,
        paymentStatus: true,
        releaseDate: true,
        updatedAt: true,
      },
    });

    console.log("Carta ativada com sucesso:", updatedLetter);

    return NextResponse.json({
      success: true,
      message: "Carta ativada com sucesso",
      letter: updatedLetter,
    });
  } catch (error) {
    console.error("Erro ao ativar carta:", error);
    return NextResponse.json(
      { error: "Erro interno do servidor" },
      { status: 500 }
    );
  }
}
