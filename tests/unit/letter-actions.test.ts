import { beforeEach, describe, expect, it, vi } from "vitest";

const { auth, letterDb } = vi.hoisted(() => ({
  auth: vi.fn(),
  letterDb: { create: vi.fn(), findUnique: vi.fn(), updateMany: vi.fn() },
}));
vi.mock("@/auth", () => ({ auth }));
vi.mock("@/lib/prisma", () => ({ prisma: { letter: letterDb } }));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));

import {
  createLetterAction,
  updateLetterAction,
} from "@/lib/actions/letter-actions";

function letterForm(extra: Record<string, string> = {}) {
  const formData = new FormData();
  const values = {
    title: "Para você",
    content: "uma mensagem qualquer",
    releaseDate: new Date(Date.now() + 86_400_000).toISOString(),
    ...extra,
  };
  Object.entries(values).forEach(([key, value]) => formData.append(key, value));
  return formData;
}

beforeEach(() => {
  auth.mockResolvedValue({ user: { id: "dono" } });
  letterDb.findUnique.mockResolvedValue({ id: "carta-1", userId: "dono" });
});

describe("criar carta", () => {
  it("ignora o status enviado pelo navegador", async () => {
    letterDb.create.mockResolvedValue({ id: "carta-1", uniqueLink: "link" });

    const result = await createLetterAction(letterForm({ status: "ACTIVE" }));

    expect(result.success).toBe(true);
    expect(letterDb.create.mock.calls[0][0].data).not.toHaveProperty("status");
  });
});

describe("editar carta", () => {
  it("só altera rascunho não pago do próprio dono", async () => {
    letterDb.updateMany.mockResolvedValue({ count: 1 });

    expect(await updateLetterAction("carta-1", letterForm())).toEqual({
      success: true,
    });
    expect(letterDb.updateMany.mock.calls[0][0].where).toEqual({
      id: "carta-1",
      userId: "dono",
      status: "DRAFT",
      paymentStatus: { not: "PAID" },
    });
  });

  it("avisa quando a carta já foi paga", async () => {
    letterDb.updateMany.mockResolvedValue({ count: 0 });

    expect((await updateLetterAction("carta-1", letterForm())).error).toMatch(
      /já foi paga/
    );
  });

  it("recusa carta de outra pessoa", async () => {
    letterDb.findUnique.mockResolvedValue({ userId: "outra pessoa" });

    expect(
      (await updateLetterAction("carta-1", letterForm())).error
    ).toBeDefined();
    expect(letterDb.updateMany).not.toHaveBeenCalled();
  });
});
