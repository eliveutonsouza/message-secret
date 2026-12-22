"use server";

import { auth } from "@/auth";
import { UserService } from "@/lib/services/user-service";
import { revalidatePath } from "next/cache";
import { updateProfileSchema, UpdateProfileInput } from "@/lib/schemas/user";
import { ZodError } from "zod";
import { prisma } from "@/lib/prisma";
import { createHash } from "crypto";

// O token da sessão equivale a uma senha: o navegador recebe só um resumo dele
function getSessionId(sessionToken: string) {
  return createHash("sha256").update(sessionToken).digest("hex");
}

export async function deleteUserAction() {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return { error: "Não autorizado" };
    }

    await UserService.deleteUser(session.user.id);

    return { success: true };
  } catch (error) {
    if (error instanceof Error) {
      return { error: "Erro ao deletar conta. Tente novamente." };
    }
    return { error: "Erro ao deletar conta. Tente novamente." };
  }
}

export async function updateProfileAction(data: UpdateProfileInput) {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return { error: "Não autorizado" };
    }

    const validatedData = updateProfileSchema.parse(data);

    await UserService.updateUser(session.user.id, {
      name: validatedData.name,
    });

    revalidatePath("/profile");
    revalidatePath("/dashboard");

    return { success: true };
  } catch (error) {
    if (error instanceof ZodError) {
      return { error: "Dados inválidos", details: error.errors };
    }
    console.error("Erro ao atualizar perfil:", error);
    return { error: "Erro ao atualizar perfil. Tente novamente." };
  }
}

export async function getUserSessionsAction() {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return { error: "Não autorizado" };
    }

    const sessions = await prisma.session.findMany({
      where: {
        userId: session.user.id,
      },
      orderBy: {
        createdAt: "desc",
      },
      select: {
        sessionToken: true,
        expires: true,
        createdAt: true,
        updatedAt: true,
      },
    });

    return {
      sessions: sessions.map(({ sessionToken, ...rest }) => ({
        id: getSessionId(sessionToken),
        ...rest,
      })),
    };
  } catch (error) {
    console.error("Erro ao buscar sessões:", error);
    return { error: "Erro ao buscar sessões. Tente novamente." };
  }
}

export async function deleteSessionAction(sessionId: string) {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return { error: "Não autorizado" };
    }

    // Verificar se a sessão pertence ao usuário
    const userSessions = await prisma.session.findMany({
      where: { userId: session.user.id },
      select: { sessionToken: true },
    });
    const userSession = userSessions.find(
      ({ sessionToken }) => getSessionId(sessionToken) === sessionId
    );

    if (!userSession) {
      return { error: "Sessão não encontrada" };
    }

    await prisma.session.delete({
      where: {
        sessionToken: userSession.sessionToken,
      },
    });

    return { success: true };
  } catch (error) {
    console.error("Erro ao deletar sessão:", error);
    return { error: "Erro ao deletar sessão. Tente novamente." };
  }
}

export async function deleteAllSessionsAction() {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return { error: "Não autorizado" };
    }

    await prisma.session.deleteMany({
      where: {
        userId: session.user.id,
      },
    });

    return { success: true };
  } catch (error) {
    console.error("Erro ao deletar todas as sessões:", error);
    return { error: "Erro ao deletar sessões. Tente novamente." };
  }
}
