import { beforeEach, describe, expect, it, vi } from "vitest";
import { Prisma } from "@prisma/client";
import { hashSync } from "bcryptjs";

const { letterDb } = vi.hoisted(() => ({
  letterDb: { findUnique: vi.fn(), update: vi.fn() },
}));
vi.mock("@/lib/prisma", () => ({ prisma: { letter: letterDb } }));

import { SecurityService } from "@/lib/services/security-service";

const DAY = 24 * 60 * 60 * 1000;
const CONTENT = "texto secreto da carta";

function mockLetter(overrides: Record<string, unknown> = {}) {
  const letter = {
    id: "carta-1",
    title: "Para você",
    status: "ACTIVE",
    paymentStatus: "PAID",
    accessPassword: null,
    maxViews: null,
    viewCount: 0,
    expiresAt: null,
    releaseDate: new Date(Date.now() - DAY),
    createdAt: new Date(Date.now() - 2 * DAY),
    ...overrides,
  };
  letterDb.findUnique.mockResolvedValue(letter);
  return letter;
}

beforeEach(() => {
  letterDb.update.mockResolvedValue({
    title: "Para você",
    content: CONTENT,
    releaseDate: new Date(),
    viewCount: 1,
  });
});

describe("antes da data de liberação", () => {
  it("devolve só título e datas, sem o texto da carta", async () => {
    const letter = mockLetter({ releaseDate: new Date(Date.now() + DAY) });

    expect(await SecurityService.getLetterAccess("link")).toEqual({
      state: "waiting",
      title: letter.title,
      releaseDate: letter.releaseDate,
      createdAt: letter.createdAt,
    });
  });

  it("não pede o texto nem o dono ao banco", async () => {
    mockLetter({ releaseDate: new Date(Date.now() + DAY) });
    await SecurityService.getLetterAccess("link");

    const { select } = letterDb.findUnique.mock.calls[0][0];
    expect(select).not.toHaveProperty("content");
    expect(select).not.toHaveProperty("user");
  });

  it("recusa abrir, mesmo com a senha certa", async () => {
    mockLetter({
      releaseDate: new Date(Date.now() + DAY),
      accessPassword: hashSync("1234", 4),
    });

    expect(await SecurityService.openLetter("link", "1234")).toEqual({
      success: false,
      error: "Carta ainda não foi liberada",
    });
    expect(letterDb.update).not.toHaveBeenCalled();
  });
});

describe("cartas que não podem ser abertas", () => {
  it.each([
    [{ status: "DRAFT" }, "Carta não está ativa"],
    [{ paymentStatus: "PENDING" }, "Pagamento pendente"],
    [{ expiresAt: new Date(Date.now() - 1000) }, "Link expirado"],
    [{ maxViews: 2, viewCount: 2 }, "Limite de visualizações atingido"],
  ])("%o", async (overrides, reason) => {
    mockLetter(overrides);

    expect(await SecurityService.getLetterAccess("link")).toEqual({
      state: "denied",
      reason,
    });
    expect(await SecurityService.openLetter("link")).toEqual({
      success: false,
      error: reason,
    });
    expect(letterDb.update).not.toHaveBeenCalled();
  });

  it("link inexistente", async () => {
    letterDb.findUnique.mockResolvedValue(null);

    expect(await SecurityService.getLetterAccess("link")).toEqual({
      state: "not-found",
    });
    expect((await SecurityService.openLetter("link")).success).toBe(false);
  });
});

describe("carta liberada", () => {
  it("abre e conta uma visualização", async () => {
    mockLetter();

    const result = await SecurityService.openLetter("link");

    expect(result).toMatchObject({
      success: true,
      letter: { content: CONTENT },
    });
    expect(letterDb.update.mock.calls[0][0].data).toEqual({
      viewCount: { increment: 1 },
    });
  });

  it("exige a senha certa", async () => {
    mockLetter({ accessPassword: hashSync("1234", 4) });

    expect(await SecurityService.getLetterAccess("link")).toEqual({
      state: "password",
      title: "Para você",
    });
    expect(await SecurityService.openLetter("link")).toMatchObject({
      error: "Senha necessária",
    });
    expect(await SecurityService.openLetter("link", "errada")).toMatchObject({
      error: "Senha incorreta",
    });
    expect(letterDb.update).not.toHaveBeenCalled();
    expect(await SecurityService.openLetter("link", "1234")).toMatchObject({
      success: true,
    });
  });

  it("respeita o limite quando outro acesso chega primeiro", async () => {
    mockLetter({ maxViews: 1 });
    letterDb.update.mockRejectedValue(
      new Prisma.PrismaClientKnownRequestError("não encontrada", {
        code: "P2025",
        clientVersion: "6",
      })
    );

    expect(await SecurityService.openLetter("link")).toEqual({
      success: false,
      error: "Limite de visualizações atingido",
    });
    expect(letterDb.update.mock.calls[0][0].where.viewCount).toEqual({ lt: 1 });
  });
});
