import { beforeEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";

const { auth, letterDb, stripe } = vi.hoisted(() => {
  process.env.STRIPE_WEBHOOK_SECRET = "segredo-de-teste";
  process.env.NEXTAUTH_URL = "https://cartas.example";
  delete process.env.STRIPE_PRICE_ID;
  return {
    auth: vi.fn(),
    letterDb: { findUnique: vi.fn(), updateMany: vi.fn() },
    stripe: {
      checkout: { sessions: { create: vi.fn() } },
      webhooks: { constructEvent: vi.fn() },
    },
  };
});
vi.mock("@/auth", () => ({ auth }));
vi.mock("@/lib/prisma", () => ({ prisma: { letter: letterDb } }));
vi.mock("@/lib/stripe", () => ({ default: stripe }));
vi.mock("next/headers", () => ({
  headers: async () => new Headers({ "stripe-signature": "assinatura" }),
}));

import { POST as createCheckout } from "@/app/api/create-checkout/route";
import { POST as stripeWebhook } from "@/app/api/webhooks/stripe/route";
import * as actions from "@/lib/actions/letter-actions";

function checkout(body: unknown) {
  return createCheckout(
    new NextRequest("https://cartas.example/api/create-checkout", {
      method: "POST",
      headers: { origin: "https://site-falso.example" },
      body: JSON.stringify(body),
    })
  );
}

const webhook = () =>
  stripeWebhook(
    new Request("https://cartas.example/api/webhooks/stripe", {
      method: "POST",
      body: "{}",
    })
  );

beforeEach(() => {
  vi.spyOn(console, "log").mockImplementation(() => {});
  vi.spyOn(console, "error").mockImplementation(() => {});
  auth.mockResolvedValue({ user: { id: "dono" } });
  stripe.checkout.sessions.create.mockResolvedValue({ id: "cs_1" });
});

describe("checkout", () => {
  it("exige login", async () => {
    auth.mockResolvedValue(null);
    expect((await checkout({ testeId: "carta-1" })).status).toBe(401);
  });

  it("recusa corpo inválido", async () => {
    expect((await checkout({ testeId: 1 })).status).toBe(400);
  });

  it("recusa carta de outra pessoa", async () => {
    letterDb.findUnique.mockResolvedValue({ userId: "outra pessoa" });
    expect((await checkout({ testeId: "carta-1" })).status).toBe(404);
  });

  it("recusa carta já paga", async () => {
    letterDb.findUnique.mockResolvedValue({
      userId: "dono",
      paymentStatus: "PAID",
    });
    expect((await checkout({ testeId: "carta-1" })).status).toBe(409);
    expect(stripe.checkout.sessions.create).not.toHaveBeenCalled();
  });

  it("cobra R$ 19,90 e volta para o próprio site", async () => {
    letterDb.findUnique.mockResolvedValue({
      userId: "dono",
      paymentStatus: "PENDING",
    });

    expect((await checkout({ testeId: "carta-1" })).status).toBe(200);
    const params = stripe.checkout.sessions.create.mock.calls[0][0];
    expect(params.line_items[0].price_data.unit_amount).toBe(1990);
    expect(params.metadata).toEqual({ testeId: "carta-1" });
    expect(params.success_url).toMatch(/^https:\/\/cartas\.example\//);
  });
});

describe("ativação da carta", () => {
  const paidEvent = {
    type: "checkout.session.completed",
    data: {
      object: {
        id: "cs_1",
        payment_status: "paid",
        metadata: { testeId: "carta-1" },
      },
    },
  };

  it("não existe como server action", () => {
    expect(Object.keys(actions).filter((name) => /activate/i.test(name))).toEqual(
      []
    );
  });

  it("recusa webhook com assinatura inválida", async () => {
    stripe.webhooks.constructEvent.mockImplementation(() => {
      throw new Error("assinatura inválida");
    });

    expect((await webhook()).status).toBe(400);
    expect(letterDb.updateMany).not.toHaveBeenCalled();
  });

  it("ativa só a carta paga e não devolve os dados do evento", async () => {
    stripe.webhooks.constructEvent.mockReturnValue(paidEvent);
    letterDb.updateMany.mockResolvedValue({ count: 1 });

    const response = await webhook();

    expect(await response.json()).toEqual({ ok: true });
    expect(letterDb.updateMany).toHaveBeenCalledWith({
      where: { id: "carta-1", paymentStatus: { not: "PAID" } },
      data: { paymentStatus: "PAID", status: "ACTIVE", paymentId: "cs_1" },
    });
  });

  it("não ativa com pagamento pendente", async () => {
    stripe.webhooks.constructEvent.mockReturnValue({
      ...paidEvent,
      data: {
        object: { ...paidEvent.data.object, payment_status: "unpaid" },
      },
    });

    expect((await webhook()).status).toBe(200);
    expect(letterDb.updateMany).not.toHaveBeenCalled();
  });

  it("responde 500 se o banco falhar, para o Stripe reenviar", async () => {
    stripe.webhooks.constructEvent.mockReturnValue(paidEvent);
    letterDb.updateMany.mockRejectedValue(new Error("banco fora do ar"));

    expect((await webhook()).status).toBe(500);
  });
});
