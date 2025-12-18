import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function POST(request: NextRequest) {
  try {
    const { letterId } = await request.json();

    if (!letterId) {
      return NextResponse.json(
        { error: "ID da carta é obrigatório" },
        { status: 400 }
      );
    }

    await prisma.letter.update({
      where: { id: letterId },
      data: {
        viewCount: {
          increment: 1,
        },
      },
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Erro ao incrementar contador de visualizações:", error);
    return NextResponse.json(
      { error: "Erro interno do servidor" },
      { status: 500 }
    );
  }
}
