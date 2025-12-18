import { NextRequest, NextResponse } from "next/server";
import { cookies } from "next/headers";

export async function POST(request: NextRequest) {
  try {
    const { letterId } = await request.json();

    if (!letterId) {
      return NextResponse.json(
        { error: "ID da carta é obrigatório" },
        { status: 400 }
      );
    }

    const cookieStore = await cookies();
    const authorizedLetters = cookieStore.get("authorized_letters")?.value;

    let authorizedIds: string[] = [];
    if (authorizedLetters) {
      try {
        authorizedIds = JSON.parse(authorizedLetters);
      } catch {
        authorizedIds = [];
      }
    }

    if (!authorizedIds.includes(letterId)) {
      authorizedIds.push(letterId);
    }

    // Definir cookie que expira em 24 horas
    cookieStore.set("authorized_letters", JSON.stringify(authorizedIds), {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      maxAge: 24 * 60 * 60, // 24 horas
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Erro ao autorizar carta na sessão:", error);
    return NextResponse.json(
      { error: "Erro interno do servidor" },
      { status: 500 }
    );
  }
}

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const letterId = searchParams.get("letterId");

    if (!letterId) {
      return NextResponse.json(
        { error: "ID da carta é obrigatório" },
        { status: 400 }
      );
    }

    const cookieStore = await cookies();
    const authorizedLetters = cookieStore.get("authorized_letters")?.value;

    if (!authorizedLetters) {
      return NextResponse.json({ authorized: false });
    }

    try {
      const authorizedIds = JSON.parse(authorizedLetters);
      const authorized = authorizedIds.includes(letterId);
      return NextResponse.json({ authorized });
    } catch {
      return NextResponse.json({ authorized: false });
    }
  } catch (error) {
    console.error("Erro ao verificar autorização:", error);
    return NextResponse.json(
      { error: "Erro interno do servidor" },
      { status: 500 }
    );
  }
}
