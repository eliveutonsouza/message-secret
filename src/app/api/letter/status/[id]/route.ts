import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;

    const letter = await prisma.letter.findUnique({
      where: { id },
      select: {
        id: true,
        title: true,
        status: true,
        paymentStatus: true,
        releaseDate: true,
        createdAt: true,
        updatedAt: true,
        accessPassword: true,
        maxViews: true,
        viewCount: true,
        expiresAt: true,
        userId: true,
      },
    });

    if (!letter) {
      return NextResponse.json(
        { error: "Carta não encontrada" },
        { status: 404 }
      );
    }

    return NextResponse.json({
      success: true,
      letter,
    });
  } catch (error) {
    console.error("Erro ao buscar status da carta:", error);
    return NextResponse.json(
      { error: "Erro interno do servidor" },
      { status: 500 }
    );
  }
}
